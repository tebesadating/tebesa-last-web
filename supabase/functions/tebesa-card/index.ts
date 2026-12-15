// Supabase Edge Function: tebesa-card — card payments through Paymegate (paid out as USDC to the owner's wallet).
//
// 1) Apps:      POST { action: "checkout", plan: "day"|"week"|"month" (or daily/weekly/monthly), initData | session }
//               -> { url, plan }  Paymegate's hosted checkout for this account and plan. One-time payment (no renewals).
//               The same unpaid checkout is reused for 30 minutes, so opening the pay page again does not pile up orders.
// 2) Paymegate: POST order.paid webhook (headers X-Paymegate-Signature / -Timestamp / -Event / -Event-Id).
//               Signature = unpadded base64url HMAC-SHA256(secret, timestamp + "." + raw body); older than 5 min is refused.
//               The order's externalId is our payments.id. Plus is added for that plan once (provider_charge_id is unique).
//               The paid amount must be at least the plan's USD price, otherwise the admins are told and nothing is given.
// 3) Apps:      POST { action: "info" } -> { card: true|false }  true only when both secrets are set (apps hide the card option otherwise).
// 4) Admin:     POST { action: "status", initData | session } (admins only) -> which secrets are set (never their values).
//
// Secrets (Supabase -> Edge Functions -> Secrets): PAYMEGATE_API_KEY (live key from Paymegate -> API Keys),
// PAYMEGATE_WEBHOOK_SECRET (Paymegate -> Webhooks -> Webhook secret). BOT_TOKEN and ADMIN_TELEGRAM_IDS are already set.
// Until PAYMEGATE_API_KEY is set, "checkout" answers 503 not_configured and the apps keep card payments hidden/off.
// Deploy with verify_jwt = false (Paymegate cannot send a Supabase token). Rollback: delete the function.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const env = {
  db: createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!),
  botToken: Deno.env.get("BOT_TOKEN") ?? "",
  apiKey: Deno.env.get("PAYMEGATE_API_KEY") ?? "",
  webhookSecret: Deno.env.get("PAYMEGATE_WEBHOOK_SECRET") ?? "",
  admins: (Deno.env.get("ADMIN_TELEGRAM_IDS") ?? "").split(",").map((s) => Number(s.trim())).filter((n) => Number.isSafeInteger(n) && n > 0),
};
Deno.serve((req) => handle(req, env));

export type Env = { db: any; botToken: string; apiKey: string; webhookSecret: string; admins: number[];
  fetchFn?: typeof fetch; tg?: (method: string, body: unknown) => Promise<unknown>; now?: () => number };

const API = "https://api.paymegate.com";
const BACK_URL = "https://tebesadating.com/app/?paid=1";
const PLAN_ALIAS: Record<string, string> = { day: "daily", week: "weekly", month: "monthly", daily: "daily", weekly: "weekly", monthly: "monthly" };
const REUSE_MS = 30 * 60_000;
export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const enc = new TextEncoder();
const hex = (u: Uint8Array) => [...u].map((b) => b.toString(16).padStart(2, "0")).join("");
async function hmacRaw(key: Uint8Array, msg: string) {
  const k = await crypto.subtle.importKey("raw", key as BufferSource, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
const sha256hex = async (s: string) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s))));
const b64url = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
function safeEq(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ---- sign-in (same checks as tebesa-location / tebesa-mod) ----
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
async function signedIn(e: Env, body: any) {
  if (typeof body.session === "string" && body.session) return await sessionUser(e.db, body.session);
  if (typeof body.initData === "string") return await miniAppUser(body.initData, e.botToken);
  return 0;
}

/** Paymegate signature check: unpadded base64url HMAC-SHA256 of `${timestamp}.${raw body}`, at most 5 minutes old. */
export async function verifySignature(secret: string, ts: string, body: string, sig: string, nowMs: number) {
  if (!secret || !/^\d{1,12}$/.test(ts) || !sig) return false;
  if (Math.abs(nowMs / 1000 - Number(ts)) > 300) return false;
  const want = b64url(await hmacRaw(enc.encode(secret), `${ts}.${body}`));
  return safeEq(sig.trim(), want);
}

// ---- Plus (same rule as rapid-processor, tebesa-pay and tebesa-mod: days are added on top of any active Plus) ----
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
  if (!chatId || chatId >= 4.5e15) return;   // email-only accounts have no Telegram chat
  try {
    if (e.tg) await e.tg("sendMessage", { chat_id: chatId, text });
    else if (e.botToken) await fetch(`https://api.telegram.org/bot${e.botToken}/sendMessage`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: chatId, text }) });
  } catch { /* best effort */ }
}
async function tellAdmins(e: Env, text: string) { for (const id of e.admins) await tgSend(e, id, text); }
const usd = (cents: number) => (cents / 100).toFixed(2);

// ---- checkout ----
async function checkout(e: Env, body: any, now: number): Promise<Response> {
  if (!e.apiKey) return json({ error: "not_configured" }, 503);
  const planId = PLAN_ALIAS[String(body.plan ?? "")];
  if (!planId) return json({ error: "bad_plan" }, 400);
  const tid = await signedIn(e, body);
  if (!tid) return json({ error: "unauthorized" }, 401);
  const { data: me } = await e.db.from("users").select("id,status").eq("telegram_id", tid).maybeSingle();
  if (!me) return json({ error: "no_profile" }, 403);
  if (["banned", "deleted", "suspended"].includes(me.status ?? "")) return json({ error: "account_restricted" }, 403);
  const { data: pl } = await e.db.from("plans").select("id,days,price_usd_cents,active").eq("id", planId).maybeSingle();
  if (!pl || pl.active === false || !(Number(pl.price_usd_cents) > 0)) return json({ error: "bad_plan" }, 400);
  const cents = Number(pl.price_usd_cents);

  // Reuse this person's unpaid checkout for the same plan and price from the last 30 minutes.
  const { data: open } = await e.db.from("payments").select("id,note,amount,created_at")
    .eq("user_id", me.id).eq("method", "card").eq("status", "pending").eq("plan_id", planId)
    .gte("created_at", new Date(now - REUSE_MS).toISOString()).order("created_at", { ascending: false }).limit(1);
  const prev = open?.[0];
  const prevUrl = prev && prev.amount === cents ? /\|(https:\/\/\S+)$/.exec(String(prev.note ?? ""))?.[1] : "";
  if (prevUrl) return json({ url: prevUrl, plan: planId });

  const { data: pay, error: insErr } = await e.db.from("payments").insert({
    user_id: me.id, plan_id: planId, method: "card", amount: cents, currency: "USD", status: "pending", note: "paymegate",
  }).select("id").single();
  if (insErr) { console.error("payment insert", insErr.message); return json({ error: "payment_save_failed" }, 500); }

  const { data: em } = await e.db.from("email_identities").select("email").eq("telegram_id", tid).maybeSingle();
  const order: Record<string, unknown> = {
    amount: usd(cents), currency: "USD", paymentMethodsKeys: ["*"], backUrl: BACK_URL,
    externalId: pay.id, metadata: { user_id: me.id, plan: planId, app: "tebesa" },
  };
  // Paymegate requires customer.email. Telegram-only members have none: use a stand-in address on our own domain
  // (no personal data in it); the card page can still ask the payer for their own email.
  order.customer = { email: em?.email || `member-${String(me.id).slice(0, 8)}@users.tebesadating.com` };
  let r: Response;
  try {
    r = await (e.fetchFn ?? fetch)(`${API}/v1/orders`, {
      method: "POST", headers: { "Content-Type": "application/json", "X-API-Key": e.apiKey }, body: JSON.stringify(order),
      signal: AbortSignal.timeout(15000),
    });
  } catch (err) {
    await e.db.from("payments").delete().eq("id", pay.id);
    console.error("paymegate unreachable", err); return json({ error: "provider_unreachable" }, 502);
  }
  const j: any = await r.json().catch(() => ({}));
  const url = j?.data?.checkoutUrl, orderId = j?.data?.orderUUID;
  if (!r.ok || typeof url !== "string" || !url.startsWith("https://")) {
    await e.db.from("payments").delete().eq("id", pay.id);
    console.error("paymegate order failed", r.status, JSON.stringify(j).slice(0, 300));
    return json({ error: "provider_error" }, 502);
  }
  await e.db.from("payments").update({ note: `paymegate:${orderId ?? ""}|${url}` }).eq("id", pay.id);
  return json({ url, plan: planId });
}

// ---- webhook ----
async function orderPaid(e: Env, ev: any, now: number): Promise<Response> {
  if (ev?.type !== "order.paid" || String(ev?.status ?? "").toUpperCase() !== "PAID") return json({ ok: true, ignored: ev?.type ?? "unknown" });
  const orderId = String(ev.orderUUID ?? "");
  const payId = String(ev.externalId ?? "");
  const charge = "paymegate:" + orderId;
  const { data: seen } = await e.db.from("payments").select("id").eq("provider_charge_id", charge).maybeSingle();
  if (seen) return json({ ok: true, duplicate: true });
  const { data: pay } = UUID.test(payId)
    ? await e.db.from("payments").select("id,user_id,plan_id,amount,status,method").eq("id", payId).maybeSingle() : { data: null };
  const paidCents = Math.round(Number(ev.amount) * 100);
  if (!pay || pay.method !== "card") {
    await tellAdmins(e, `⚠️ Card payment (Paymegate) not matched: order ${orderId}, ${ev.amount} ${ev.currency}, ${ev.customerEmail ?? ""}. Give Plus by hand in the admin panel.`);
    return json({ ok: true, unmatched: true });
  }
  if (pay.status === "approved") return json({ ok: true, duplicate: true });
  if (String(ev.currency).toUpperCase() !== "USD" || !(paidCents >= pay.amount)) {
    await tellAdmins(e, `⚠️ Card payment (Paymegate) amount does not match: order ${orderId}, paid ${ev.amount} ${ev.currency}, expected ${usd(pay.amount)} USD. Plus NOT given; check it in the admin panel.`);
    return json({ ok: true, mismatch: true });
  }
  const { data: pl } = await e.db.from("plans").select("days").eq("id", pay.plan_id).maybeSingle();
  if (!pl) return json({ error: "plan_missing" }, 500);
  const at = new Date(now).toISOString();
  // Only the first delivery moves this payment to approved, so retries can't give Plus twice.
  const { data: won, error: upErr } = await e.db.from("payments")
    .update({ status: "approved", provider_charge_id: charge, paid_at: at, reviewed_at: at })
    .eq("id", pay.id).neq("status", "approved").select("id").maybeSingle();
  if (upErr) {
    if (String(upErr.code) === "23505") return json({ ok: true, duplicate: true });
    return json({ error: "payment_save_failed" }, 500);
  }
  if (!won) return json({ ok: true, duplicate: true });
  let until: string;
  try { until = await grantPlus(e.db, pay.user_id, pl.days, now); }
  catch (err) {
    await e.db.from("payments").update({ status: "pending", provider_charge_id: null, paid_at: null, reviewed_at: null }).eq("id", pay.id);
    console.error("grant failed", err); return json({ error: "grant_failed" }, 500);   // Paymegate retries
  }
  const text = `🌟 Tebesa Plus is active until ${until.slice(0, 10)}. Enjoy!`;
  await e.db.from("notifications").insert({ user_id: pay.user_id, type: "gold", body: text, read: false });
  const { data: u } = await e.db.from("users").select("telegram_id").eq("id", pay.user_id).maybeSingle();
  await tgSend(e, Number(u?.telegram_id), text);
  return json({ ok: true, until });
}

export async function handle(req: Request, e: Env): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "post_only" }, 405);
  const now = e.now ? e.now() : Date.now();
  try {
    const raw = await req.text();
    if (raw.length > 200_000) return json({ error: "payload_too_large" }, 413);
    const sig = req.headers.get("x-paymegate-signature");
    if (sig !== null) {
      const ok = await verifySignature(e.webhookSecret, req.headers.get("x-paymegate-timestamp") ?? "", raw, sig, now);
      if (!ok) return json({ error: "bad_signature" }, 401);
      let ev: any; try { ev = JSON.parse(raw); } catch { return json({ error: "bad_json" }, 400); }
      return await orderPaid(e, ev, now);
    }
    let body: any; try { body = JSON.parse(raw); } catch { return json({ error: "bad_json" }, 400); }
    if (body?.action === "info") return json({ card: !!(e.apiKey && e.webhookSecret) });   // public: may the apps show the card option?
    if (body?.action === "checkout") return await checkout(e, body, now);
    if (body?.action === "status") {
      const tid = await signedIn(e, body ?? {});
      if (!tid) return json({ error: "unauthorized" }, 401);
      if (!e.admins.includes(tid)) return json({ error: "forbidden" }, 403);
      return json({ api_key: !!e.apiKey, webhook_secret: !!e.webhookSecret });
    }
    return json({ error: "unknown_action" }, 400);
  } catch (err) {
    console.error("card error", err);
    return json({ error: "server_error" }, 500);
  }
}
