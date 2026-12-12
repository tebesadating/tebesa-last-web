// Supabase Edge Function: tebesa-polar  (NEW, does not change any existing function)
//
// Card payments through Polar turn on Tebesa Plus by themselves.
//
// 1) Apps:  POST { action: "checkout", plan: "day" | "week" | "month", initData | session }
//           -> { url }  the Polar checkout link for that plan, with ?reference_id=tb_<user id> so the payment
//           can be matched to the account (Polar copies reference_id into the order's metadata).
// 2) Polar: POST webhook (Standard Webhooks signature, secret POLAR_WEBHOOK_SECRET).
//           order.paid    -> Plus for the plan that was really bought (from the Polar product, never from the
//                            link): one-time = 1 day, weekly subscription = 7 days, monthly = 30 days.
//                            Renewals (billing_reason subscription_cycle) add the next period the same way.
//           order.refunded -> payment marked refunded and the admins are told (Plus is NOT removed automatically).
//           Anything else is acknowledged and ignored.
//
// Safety:
//  - Every webhook must carry a valid signature less than 5 minutes old, otherwise 401.
//  - One order gives Plus once: payments.provider_charge_id = "polar:<order id>" (unique, see the migration).
//  - Matching: the link's reference (tb_<user id>), else the subscription's first payment, else the payer's email
//    if it is a Tebesa sign-in email. Anything else is never guessed: the admins get a Telegram message.
//
// Secrets: POLAR_WEBHOOK_SECRET (whsec_... from Polar), BOT_TOKEN and ADMIN_TELEGRAM_IDS (already set).
// Deploy: verify_jwt = false. Needs the migration polar_payments.sql (allows method 'polar' / currency 'USD').
// Rollback: delete this function (and the webhook in Polar). The apps fall back to card receipts by themselves.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const env = {
  db: createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!),
  botToken: Deno.env.get("BOT_TOKEN") ?? "",
  webhookSecret: Deno.env.get("POLAR_WEBHOOK_SECRET") ?? "",
  admins: (Deno.env.get("ADMIN_TELEGRAM_IDS") ?? "").split(",").map((s) => Number(s.trim())).filter((n) => Number.isSafeInteger(n) && n > 0),
};
Deno.serve((req) => handle(req, env));

// ---------------------------------------------------------------------------------------------------------
// Plain Web APIs below, so it can be tested without Deno (see test-polar.ts).
// ---------------------------------------------------------------------------------------------------------
export type Env = { db: any; botToken: string; webhookSecret: string; admins: number[]; tg?: (method: string, body: unknown) => Promise<unknown>; now?: () => number };

/** Polar checkout links, one per plan (same as the apps and the website). */
export const POLAR_LINKS: Record<string, string> = {
  daily: "https://buy.polar.sh/polar_cl_uQ1O6soxsafjzgIDhz1EquPj7JTMPgORRC2RA16EYBQ",
  weekly: "https://buy.polar.sh/polar_cl_aJMe3qOS2kMoC4sk1PWqpO2JXnuTYN3xcG7ya2gDWGq",
  monthly: "https://buy.polar.sh/polar_cl_OJbCPA7jwwQAHmV6lhZ4rl5nzp97XitbgQqTq0CKLWF",
};
const PLAN_ALIAS: Record<string, string> = { day: "daily", week: "weekly", month: "monthly", daily: "daily", weekly: "weekly", monthly: "monthly" };

export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const enc = new TextEncoder();
const hex = (u: Uint8Array) => [...u].map((b) => b.toString(16).padStart(2, "0")).join("");
async function hmacRaw(key: Uint8Array, msg: string) {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
const sha256hex = async (s: string) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s))));
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
function unb64(s: string): Uint8Array | null { try { return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); } catch { return null; } }
function safeEq(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ---- sign-in for the "checkout" action (same checks as tebesa-location) ----------------------------------
async function miniAppUser(initData: string, botToken: string): Promise<number> {
  const p = new URLSearchParams(initData);
  const hash = p.get("hash");
  if (!hash || !botToken || !p.has("user")) return 0;
  p.delete("hash");
  const dcs = [...p.entries()].map(([k, v]) => `${k}=${v}`).sort().join("\n");
  const secret = await hmacRaw(enc.encode("WebAppData"), botToken);
  if (!safeEq(hex(await hmacRaw(secret, dcs)), hash)) return 0;
  const age = Date.now() / 1000 - Number(p.get("auth_date") ?? 0);
  if (!Number.isFinite(age) || age > 86400 || age < -30) return 0;
  try { const id = JSON.parse(p.get("user") ?? "null")?.id; return Number.isSafeInteger(id) && id > 0 ? id : 0; } catch { return 0; }
}
async function sessionUser(db: any, token: string): Promise<number> {
  if (!/^[a-f0-9]{64}$/.test(token)) return 0;
  const { data: s } = await db.from("app_sessions").select("telegram_id,expires_at,revoked_at")
    .eq("token_hash", await sha256hex(token)).maybeSingle();
  if (!s || s.revoked_at || new Date(s.expires_at).getTime() <= Date.now()) return 0;
  return Number(s.telegram_id) || 0;
}

// ---- Standard Webhooks signature (Polar) -----------------------------------------------------------------
/** True if one of the v1 signatures matches. Tries the Standard Webhooks key (base64 after "whsec_") and
 *  Polar's older key (the UTF-8 bytes of the whole secret), as Polar's own SDK does. */
export async function verifySignature(secret: string, id: string, ts: string, body: string, header: string, nowMs: number) {
  if (!secret || !id || !ts || !header) return false;
  const t = Number(ts);
  if (!Number.isFinite(t) || Math.abs(nowMs / 1000 - t) > 300) return false;
  const keys: Uint8Array[] = [];
  const std = unb64(secret.replace(/^whsec_/, "")); if (std && std.length) keys.push(std);
  keys.push(enc.encode(secret));
  const given = header.split(" ").map((p) => p.trim()).filter((p) => p.startsWith("v1,")).map((p) => p.slice(3));
  for (const k of keys) {
    const want = b64(await hmacRaw(k, `${id}.${ts}.${body}`));
    if (given.some((g) => safeEq(g, want))) return true;
  }
  return false;
}

// ---- Plus ------------------------------------------------------------------------------------------------
/** Same logic as grantGold() in rapid-processor and tebesa-pay: adds days on top of any Plus already active. */
async function grantPlus(db: any, userId: string, days: number, now: number) {
  const { data } = await db.from("subscriptions").select("expires_at").eq("user_id", userId).maybeSingle();
  const cur = data?.expires_at ? new Date(data.expires_at).getTime() : 0;
  const expires = new Date(Math.max(cur, now) + days * 86400000).toISOString();
  const { error } = await db.from("subscriptions").upsert(
    { user_id: userId, expires_at: expires, reminded: false, expired_notified: false }, { onConflict: "user_id" });
  if (error) throw new Error("grant_failed: " + error.message);
  return expires;
}
async function tgSend(e: Env, chatId: number, text: string) {
  if (!chatId || chatId >= 4.5e15) return;   // email-only accounts have no real Telegram chat
  try {
    if (e.tg) await e.tg("sendMessage", { chat_id: chatId, text });
    else if (e.botToken) await fetch(`https://api.telegram.org/bot${e.botToken}/sendMessage`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: chatId, text }) });
  } catch { /* best effort */ }
}
async function tellAdmins(e: Env, text: string) { for (const id of e.admins) await tgSend(e, id, text); }

/** Which plan was really bought: one-time product = daily, weekly subscription = weekly, monthly = monthly. */
export function planOf(order: any): string | null {
  const interval = order?.product?.recurring_interval ?? order?.subscription?.recurring_interval ?? null;
  const count = Number(order?.product?.recurring_interval_count ?? order?.subscription?.recurring_interval_count ?? 1) || 1;
  if (interval === "month" && count === 1) return "monthly";
  if (interval === "week" && count === 1) return "weekly";
  if (interval == null) return "daily";
  return null;
}
const refOf = (o: any) => [o?.metadata?.reference_id, o?.subscription?.metadata?.reference_id, o?.checkout?.metadata?.reference_id]
  .map((v) => typeof v === "string" ? /^tb_(.+)$/.exec(v)?.[1] : undefined).find((v) => v && UUID.test(v));

async function orderPaid(e: Env, order: any, now: number): Promise<Response> {
  if (!order?.id) return json({ error: "bad_order" }, 400);
  if (order.status && !["paid", "partially_refunded"].includes(order.status) && order.paid !== true) return json({ ok: true, ignored: "not_paid" });
  const charge = "polar:" + order.id;
  const { data: seen } = await e.db.from("payments").select("id").eq("provider_charge_id", charge).maybeSingle();
  if (seen) return json({ ok: true, duplicate: true });

  const email = order?.customer?.email ?? order?.customer_email ?? "";
  const sub = order?.subscription_id ?? order?.subscription?.id ?? null;
  let userId = refOf(order) ?? null;
  if (!userId && sub) {   // a renewal without metadata: find who started this subscription
    const { data: prev } = await e.db.from("payments").select("user_id").eq("note", "polar_sub:" + sub).limit(1).maybeSingle();
    userId = prev?.user_id ?? null;
  }
  if (!userId && email) {   // last try: the payer's email is the sign-in email of a Tebesa account
    const { data: ei } = await e.db.from("email_identities").select("telegram_id").eq("email", String(email).toLowerCase()).maybeSingle();
    const { data: byMail } = ei ? await e.db.from("users").select("id").eq("telegram_id", ei.telegram_id).maybeSingle() : { data: null };
    userId = byMail?.id ?? null;
  }
  const { data: user } = userId ? await e.db.from("users").select("id,telegram_id,name").eq("id", userId).maybeSingle() : { data: null };
  const plan = planOf(order);
  const usd = (Number(order.total_amount ?? order.amount ?? 0) / 100).toFixed(2);
  if (!user || !plan) {
    await tellAdmins(e, `⚠️ Card payment (Polar) not matched to an account: order ${order.id}, $${usd}, ${email || "no email"}. ` +
      (plan ? "" : "Unknown product. ") + "Give Plus by hand in the admin panel.");
    return json({ ok: true, unmatched: true });
  }
  const { data: pl } = await e.db.from("plans").select("id,days").eq("id", plan).maybeSingle();
  if (!pl) return json({ error: "plan_missing" }, 500);

  const { data: pay, error: insErr } = await e.db.from("payments").insert({
    user_id: user.id, plan_id: pl.id, method: "polar", amount: Math.round(Number(order.total_amount ?? 0)), currency: "USD",
    status: "approved", provider_charge_id: charge, note: sub ? "polar_sub:" + sub : "polar",
    paid_at: new Date(now).toISOString(), reviewed_at: new Date(now).toISOString(),
  }).select("id").single();
  if (insErr) {
    if (String(insErr.code) === "23505") return json({ ok: true, duplicate: true });   // another delivery got here first
    return json({ error: "payment_save_failed" }, 500);
  }
  let until: string;
  try { until = await grantPlus(e.db, user.id, pl.days, now); }
  catch (err) {
    await e.db.from("payments").delete().eq("id", pay.id);   // let Polar's retry try again
    console.error("grant failed", err);
    return json({ error: "grant_failed" }, 500);
  }
  const text = `🌟 Tebesa Plus is active until ${until.slice(0, 10)}. Enjoy!`;
  await e.db.from("notifications").insert({ user_id: user.id, type: "gold", body: text, read: false });
  await tgSend(e, Number(user.telegram_id), text);
  return json({ ok: true, until });
}

async function orderRefunded(e: Env, order: any): Promise<Response> {
  if (!order?.id) return json({ ok: true });
  const { data: pay } = await e.db.from("payments").update({ status: "refunded" }).eq("provider_charge_id", "polar:" + order.id)
    .select("user_id").maybeSingle();
  const { data: u } = pay ? await e.db.from("users").select("name,telegram_id").eq("id", pay.user_id).maybeSingle() : { data: null };
  await tellAdmins(e, `↩️ Card payment refunded in Polar: order ${order.id}${u ? ` (${u.name}, Telegram ID ${u.telegram_id})` : ""}. ` +
    "Plus was not removed. Use Remove Plus in the admin panel if needed.");
  return json({ ok: true });
}

export async function handle(req: Request, e: Env): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "post_only" }, 405);
  const now = e.now ? e.now() : Date.now();
  try {
    const raw = await req.text();
    if (raw.length > 1_000_000) return json({ error: "payload_too_large" }, 413);

    // ---- Polar webhook ----
    const wid = req.headers.get("webhook-id");
    if (wid) {
      const ok = await verifySignature(e.webhookSecret, wid, req.headers.get("webhook-timestamp") ?? "", raw, req.headers.get("webhook-signature") ?? "", now);
      if (!ok) return json({ error: "bad_signature" }, 401);
      let ev: any; try { ev = JSON.parse(raw); } catch { return json({ error: "bad_json" }, 400); }
      if (ev?.type === "order.paid") return await orderPaid(e, ev.data, now);
      if (ev?.type === "order.refunded") return await orderRefunded(e, ev.data);
      return json({ ok: true, ignored: ev?.type ?? "unknown" });
    }

    // ---- apps: personal checkout link ----
    let body: any; try { body = JSON.parse(raw); } catch { return json({ error: "bad_json" }, 400); }
    if (!body || body.action !== "checkout") return json({ error: "unknown_action" }, 400);
    // Until the Polar webhook is set up (secret added), the apps keep using card receipts.
    if (!e.webhookSecret) return json({ error: "not_configured" }, 503);
    const plan = PLAN_ALIAS[String(body.plan ?? "")];
    if (!plan) return json({ error: "bad_plan" }, 400);
    let tid = 0;
    if (typeof body.session === "string" && body.session) tid = await sessionUser(e.db, body.session);
    else if (typeof body.initData === "string") tid = await miniAppUser(body.initData, e.botToken);
    if (!tid) return json({ error: "unauthorized" }, 401);
    const { data: me } = await e.db.from("users").select("id,status").eq("telegram_id", tid).maybeSingle();
    if (!me) return json({ error: "no_profile" }, 403);
    if (["banned", "deleted", "suspended"].includes(me.status ?? "")) return json({ error: "account_restricted" }, 403);
    const q = new URLSearchParams({ reference_id: "tb_" + me.id });
    const { data: em } = await e.db.from("email_identities").select("email").eq("telegram_id", tid).maybeSingle();
    if (em?.email) q.set("customer_email", em.email);
    return json({ url: POLAR_LINKS[plan] + "?" + q.toString(), plan });
  } catch (err) {
    console.error("polar error", err);
    return json({ error: "server_error" }, 500);
  }
}
