// Supabase Edge Function: tebesa-social — unmatch, super likes, read-receipt / online privacy, online status.
// New function (2026-12-16); rapid-processor is not changed. Auth: Telegram Mini App initData or a tebesa-gateway session.
//
// Actions (POST JSON { action, initData | session, ... }):
//   privacy_get                         -> { read_receipts, show_online, height }   (my saved settings)
//   plus_popup                          -> { show, until }  "You got Tebesa Plus" pop-up: true once per new Plus (any device).
//                                           Shown only when a "…active until…" gold notice came in the last 2 days and this
//                                           Plus end date wasn't celebrated yet (users.plus_seen_until, set atomically here).
//   likes_preview                       -> { count, previews: [{ blur }] }  for the Likes tab of free members: how many people
//                                           liked me (not answered yet) and up to 12 tiny 12-px-wide PNGs of their first
//                                           photo (data: URLs, cached in public.photo_blurs). No ids or names: the real
//                                           photo can't be recovered from them.
//   limits                              -> { plus, swipes_max, likes_max, swipes_left, likes_left, reset_at }  today's allowance
//   discover { filters }                -> rapid-processor "discover", but stops at my daily swipe allowance (rules below)
//   swipe { target, dir: like|pass }    -> rapid-processor "swipe" after checking the daily rules: 429 swipe_limit / like_limit
//                                           (+ { max, reset_at }). Swiping the same person again doesn't count.
//   stars_invoice { plan }              -> { url, payment }  Telegram Stars invoice titled "Tebesa Plus" (tebesa-pay approves it)
//   Daily rules (admin panel -> Settings -> Rules; app_settings key "rules"): free_swipes, free_likes, plus_swipes, plus_likes.
//   Defaults 20 / 8 / 40 / 15. Day = Addis Ababa day. The old app still calls rapid-processor directly (its own rules).
//   profile_set { height }              -> { height }  height in cm (120-230), null clears it (users.height_cm)
//   heights     { ids: [uuid] (<=100) } -> { heights: { [id]: cm } }  for profile cards (only people who set one)
//   privacy_set { read_receipts?, show_online? } -> { read_receipts, show_online }   (saved on the server for all devices)
//   presence    { ids: [uuid] (<=100) } -> { online: { [id]: true } }  only people who allow it, not in ghost mode,
//                                           not blocked either way, seen in the last 5 minutes. Also marks me as seen.
//   unmatch     { target }              -> { ok }  my like becomes a pass (the match and its notices go, by trigger),
//                                           the chat is hidden for BOTH people and nobody can message the other again
//                                           (table unmatches; tebesa-chat checks it) until they match again.
//   superlike   { target }              -> { ok, matched, left }  a like that is shown with a star to the other person
//                                           (table super_likes) and tells them on Telegram. Uses rapid-processor "swipe"
//                                           so every like rule still applies (eligible profile, blocks, free daily swipes).
//                                           Allowance per Addis Ababa day: 1 free, 5 with Plus.
//   cron_expiry { nonce }               -> daily job (pg_cron "tebesa-gold-expiry", 06:00 UTC): tells members their Plus ends
//                                           in 3 days, and that it has ended. Signed in by a one-time code the job writes
//                                           to public.cron_nonces just before calling (no shared secret needed).
//   cron_receipts { nonce }             -> daily job (pg_cron "tebesa-clean-receipts"): deletes Telebirr receipt pictures from
//                                           Storage 3 days after an admin approved or rejected the payment. Receipts still
//                                           waiting for review are never deleted. The payment record stays (receipt_path -> null).
//   details {ids ≤100}                  -> { details: { id: {height, religion, city} } }  for Discover cards (skips restricted users)
//   supers                              -> { ids, profiles, left, limit }  who super liked me (and I haven't answered yet),
//                                           with small profile cards (first name, age, photos) — shown to free members too
//
// Secrets: BOT_TOKEN (already set). Deploy with verify_jwt = false. Rollback: delete the function (apps then fall back).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import { decode } from "https://deno.land/x/imagescript@1.3.0/mod.ts";

const env = {
  db: createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!),
  botToken: Deno.env.get("BOT_TOKEN") ?? "",
  sbUrl: Deno.env.get("SUPABASE_URL") ?? "",
  serviceKey: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
};
Deno.serve((req) => handle(req, env));

export type Env = { db: any; botToken: string; sbUrl: string; serviceKey: string;
  fetchFn?: typeof fetch; tg?: (method: string, body: unknown) => Promise<unknown>; now?: () => number };

export const SUPER_FREE = 1, SUPER_PLUS = 5;
const ONLINE_MS = 5 * 60_000;
const TZ_OFFSET_MS = 3 * 3600_000;   // Addis Ababa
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
function safeEq(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RESTRICTED = ["banned", "deleted", "suspended"];
export const dayStart = (now: number) => new Date(Math.floor((now + TZ_OFFSET_MS) / 86400000) * 86400000 - TZ_OFFSET_MS).toISOString();

// ---- sign-in (same checks as tebesa-card / tebesa-location) ----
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
/** Signed Mini App style initData for a user this function has already authenticated (same as tebesa-gateway). */
export async function mintInitData(telegramId: number, botToken: string) {
  const p = new URLSearchParams();
  p.set("auth_date", String(Math.floor(Date.now() / 1000)));
  p.set("user", JSON.stringify({ id: telegramId }));
  const dcs = [...p.entries()].map(([k, v]) => `${k}=${v}`).sort().join("\n");
  const secret = await hmacRaw(enc.encode("WebAppData"), botToken);
  p.set("hash", hex(await hmacRaw(secret, dcs)));
  return p.toString();
}

async function isPlus(db: any, uid: string, now: number) {
  const { data } = await db.from("subscriptions").select("expires_at").eq("user_id", uid).maybeSingle();
  return !!data?.expires_at && new Date(data.expires_at).getTime() > now;
}
async function blockedEither(db: any, a: string, b: string) {
  const { data } = await db.from("blocks").select("blocker")
    .or(`and(blocker.eq.${a},blocked.eq.${b}),and(blocker.eq.${b},blocked.eq.${a})`).limit(1);
  return (data ?? []).length > 0;
}
async function superAllowance(db: any, me: string, now: number) {
  const limit = (await isPlus(db, me, now)) ? SUPER_PLUS : SUPER_FREE;
  const { data } = await db.from("super_likes").select("target").eq("sender", me).gte("created_at", dayStart(now));
  return { limit, left: Math.max(0, limit - (data ?? []).length) };
}
async function tgSend(e: Env, chatId: number, text: string) {
  if (!chatId || chatId >= 4.5e15) return;   // email-only accounts have no Telegram chat
  try {
    if (e.tg) await e.tg("sendMessage", { chat_id: chatId, text });
    else if (e.botToken) await fetch(`https://api.telegram.org/bot${e.botToken}/sendMessage`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: chatId, text }) });
  } catch { /* best effort */ }
}

/** A tiny (12 px wide) PNG of a photo as a data: URL, for blurred previews. Cached by photo URL. */
export async function blurOf(e: Env, url: string, budget: { left: number }): Promise<string | null> {
  const { data: hit } = await e.db.from("photo_blurs").select("data").eq("url", url).maybeSingle();
  if (hit?.data) return hit.data;
  if (budget.left <= 0 || !/^https:\/\//.test(url)) return null;
  budget.left--;
  try {
    const r = await (e.fetchFn ?? fetch)(url);
    if (!r.ok) return null;
    const buf = new Uint8Array(await r.arrayBuffer());
    if (buf.length > 6_000_000) return null;
    const img: any = await decode(buf);
    img.resize(12, Math.max(8, Math.min(24, Math.round(12 * img.height / img.width))));
    const png: Uint8Array = await img.encode(1);
    let bin = ""; for (const b of png) bin += String.fromCharCode(b);
    const data = "data:image/png;base64," + btoa(bin);
    await e.db.from("photo_blurs").upsert({ url, data });
    return data;
  } catch { return null; }
}

// ---- Daily rules (editable in the admin panel) ----
export const RULE_DEFAULTS = { free_swipes: 20, free_likes: 8, plus_swipes: 40, plus_likes: 15 };
export async function getRules(db: any): Promise<typeof RULE_DEFAULTS> {
  const { data } = await db.from("app_settings").select("value").eq("key", "rules").maybeSingle();
  const v = data?.value ?? {};
  const n = (x: unknown, d: number) => { const k = Math.floor(Number(x)); return Number.isFinite(k) && k >= 0 ? k : d; };
  return { free_swipes: n(v.free_swipes, 20), free_likes: n(v.free_likes, 8), plus_swipes: n(v.plus_swipes, 40), plus_likes: n(v.plus_likes, 15) };
}
/** Today's allowance for me (Addis Ababa day). Same counting as rapid-processor: every new swipe row made today. */
export async function allowance(e: Env, me: string, now: number) {
  const [rules, plus] = await Promise.all([getRules(e.db), isPlus(e.db, me, now)]);
  const start = dayStart(now);
  const [{ count: swipes }, { count: likes }] = await Promise.all([
    e.db.from("swipes").select("target", { count: "exact", head: true }).eq("swiper", me).gte("created_at", start),
    e.db.from("swipes").select("target", { count: "exact", head: true }).eq("swiper", me).eq("action", "like").gte("created_at", start),
  ]);
  const swipesMax = plus ? rules.plus_swipes : rules.free_swipes, likesMax = plus ? rules.plus_likes : rules.free_likes;
  return { plus, swipes_max: swipesMax, likes_max: likesMax,
    swipes_left: Math.max(0, swipesMax - (swipes ?? 0)), likes_left: Math.max(0, likesMax - (likes ?? 0)),
    reset_at: new Date(new Date(start).getTime() + 86400000).toISOString() };
}
/** null = allowed; otherwise the 429 answer. A swipe on someone I already swiped doesn't use a swipe (like rapid-processor),
 *  but turning a pass into a like does use a like. */
async function checkSwipe(e: Env, me: string, target: string, like: boolean, now: number) {
  const { data: prev } = await e.db.from("swipes").select("action").eq("swiper", me).eq("target", target).maybeSingle();
  const a = await allowance(e, me, now);
  if (!prev && a.swipes_left <= 0) return json({ error: "swipe_limit", plus: a.plus, max: a.swipes_max, reset_at: a.reset_at }, 429);
  if (like && prev?.action !== "like" && a.likes_left <= 0) return json({ error: "like_limit", plus: a.plus, max: a.likes_max, reset_at: a.reset_at }, 429);
  return null;
}
async function rapid(e: Env, tid: number, payload: Record<string, unknown>) {
  const r = await (e.fetchFn ?? fetch)(`${e.sbUrl}/functions/v1/rapid-processor`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${e.serviceKey}`, apikey: e.serviceKey },
    body: JSON.stringify({ ...payload, initData: await mintInitData(tid, e.botToken) }),
  });
  const out: any = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, out };
}

export const RECEIPT_KEEP_DAYS = 3;
/** Deletes receipt pictures of payments that were approved or rejected more than RECEIPT_KEEP_DAYS days ago. */
export async function cleanReceipts(e: Env, now: number) {
  const cutoff = now - RECEIPT_KEEP_DAYS * 86400000;
  const { data: rows, error } = await e.db.from("payments").select("id,receipt_path,status,reviewed_at,created_at")
    .in("status", ["approved", "rejected"]).limit(2000);
  if (error) throw new Error("db_payments: " + error.message);
  // Checked more than 3 days ago (old rows without a review time count from when they were made).
  const due = (rows ?? []).filter((r: any) => r.receipt_path &&
    new Date(r.reviewed_at ?? r.created_at).getTime() < cutoff);
  let deleted = 0, failed = 0;
  for (let i = 0; i < due.length; i += 100) {
    const batch = due.slice(i, i + 100);
    const { error: rmErr } = await e.db.storage.from("receipts").remove(batch.map((r: any) => r.receipt_path));
    if (rmErr) { failed += batch.length; console.error("receipt remove failed", rmErr.message ?? rmErr); continue; }
    await e.db.from("payments").update({ receipt_path: null }).in("id", batch.map((r: any) => r.id));
    deleted += batch.length;
  }
  return { deleted, failed, kept_days: RECEIPT_KEEP_DAYS };
}

/** Daily Plus reminders (same rules and flags as rapid-processor's old cron_expiry, with the name "Tebesa Plus"). */
export async function plusExpiry(e: Env, now: number) {
  const DAY = 86400000, iso = (t: number) => new Date(t).toISOString();
  const tell = async (userId: string, text: string) => {
    await e.db.from("notifications").insert({ user_id: userId, type: "gold", body: text, read: false });
    const { data: u } = await e.db.from("users").select("telegram_id").eq("id", userId).maybeSingle();
    await tgSend(e, Number(u?.telegram_id), text);
  };
  const { data: ending } = await e.db.from("subscriptions").select("user_id,expires_at").eq("reminded", false)
    .gt("expires_at", iso(now)).lte("expires_at", iso(now + 3 * DAY));
  for (const s of ending ?? []) {
    await tell(s.user_id, `⏳ Your Tebesa Plus ends on ${String(s.expires_at).slice(0, 10)}. Renew any time to keep your extras.`);
    await e.db.from("subscriptions").update({ reminded: true }).eq("user_id", s.user_id);
  }
  const { data: ended } = await e.db.from("subscriptions").select("user_id,expires_at").eq("expired_notified", false).lte("expires_at", iso(now));
  let told = 0;
  for (const s of ended ?? []) {
    // Only tell people whose Plus ended in the last 3 days; older ones are just marked (no late messages).
    if (new Date(s.expires_at).getTime() > now - 3 * DAY) { await tell(s.user_id, "Your Tebesa Plus has ended. You're back on the free plan, and your matches and chats stay. Renew any time."); told++; }
    await e.db.from("subscriptions").update({ expired_notified: true }).eq("user_id", s.user_id);
  }
  return { reminded: ending?.length ?? 0, ended: told, marked: (ended?.length ?? 0) - told };
}

export async function handle(req: Request, e: Env): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "post_only" }, 405);
  const now = e.now ? e.now() : Date.now();
  try {
    const raw = await req.text();
    if (raw.length > 50_000) return json({ error: "payload_too_large" }, 413);
    let body: any; try { body = JSON.parse(raw); } catch { return json({ error: "bad_json" }, 400); }
    if (!body || typeof body !== "object") return json({ error: "bad_request" }, 400);
    if (body.action === "cron_expiry" || body.action === "cron_receipts") {
      const nonce = String(body.nonce ?? "");
      if (!/^[a-f0-9]{48}$/.test(nonce)) return json({ error: "unauthorized" }, 401);
      const { data: used } = await e.db.from("cron_nonces").delete().eq("nonce", nonce).gte("created_at", new Date(now - 10 * 60_000).toISOString()).select("nonce");
      if (!used?.length) return json({ error: "unauthorized" }, 401);
      await e.db.from("cron_nonces").delete().lt("created_at", new Date(now - 86400000).toISOString());
      const out = body.action === "cron_receipts" ? await cleanReceipts(e, now) : await plusExpiry(e, now);
      console.log(body.action, JSON.stringify(out));
      return json({ ok: true, ...out });
    }
    let tid = 0;
    if (typeof body.session === "string" && body.session) tid = await sessionUser(e.db, body.session);
    else if (typeof body.initData === "string") tid = await miniAppUser(body.initData, e.botToken);
    if (!tid) return json({ error: "unauthorized" }, 401);
    const { data: me } = await e.db.from("users").select("id,name,status,read_receipts,show_online,height_cm").eq("telegram_id", tid).maybeSingle();
    if (!me) return json({ error: "no_profile" }, 403);
    if (RESTRICTED.includes(me.status ?? "")) return json({ error: "account_restricted" }, 403);
    const action = body.action;

    if (action === "limits") return json(await allowance(e, me.id, now));

    if (action === "discover") {
      const a = await allowance(e, me.id, now);
      if (a.swipes_left <= 0) return json({ profiles: [], gold: a.plus, limitReached: true, swipesLeft: 0, likesLeft: a.likes_left, resetAt: a.reset_at, plus: a.plus });
      const r = await rapid(e, tid, { action: "discover", filters: body.filters ?? {} });
      if (!r.ok) return json(r.out?.error ? r.out : { error: "discover_failed" }, r.status || 500);
      const profiles = (r.out.profiles ?? []).slice(0, a.swipes_left);
      return json({ ...r.out, profiles, swipesLeft: a.swipes_left, likesLeft: a.likes_left, resetAt: r.out.resetAt ?? a.reset_at, plus: a.plus });
    }

    if (action === "swipe") {
      const target = String(body.target ?? "");
      if (!UUID.test(target) || target === me.id) return json({ error: "bad_target" }, 400);
      const like = body.dir === "like";
      const stop = await checkSwipe(e, me.id, target, like, now);
      if (stop) return stop;
      const r = await rapid(e, tid, { action: "swipe", target, dir: like ? "like" : "pass" });
      if (!r.ok || !r.out?.ok) return json(r.out?.error ? r.out : { error: "swipe_failed" }, r.ok ? 500 : r.status);
      const a = await allowance(e, me.id, now);
      return json({ ...r.out, swipes_left: a.swipes_left, likes_left: a.likes_left });
    }

    if (action === "stars_invoice") {
      const plan = String(body.plan ?? "");
      const { data: pl } = await e.db.from("plans").select("id,days,price_stars,active").eq("id", plan).maybeSingle();
      if (!pl || !pl.active) return json({ error: "bad_plan" }, 400);
      const stars = Number(pl.price_stars);
      if (!Number.isInteger(stars) || stars < 1 || stars > 10000) return json({ error: "stars_price_missing" }, 400);
      const { data: pay, error: pErr } = await e.db.from("payments").insert({
        user_id: me.id, plan_id: pl.id, method: "stars", amount: stars, currency: "XTR", status: "pending",
      }).select("id").single();
      if (pErr) return json({ error: "payment_failed" }, 500);
      const label = { daily: "Daily", weekly: "Weekly", monthly: "Monthly" }[pl.id as string] ?? pl.id;
      const call = (m: string, b: unknown) => e.tg ? e.tg(m, b) : fetch(`https://api.telegram.org/bot${e.botToken}/${m}`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).then((r) => r.json());
      const res: any = await call("createInvoiceLink", {
        title: `Tebesa Plus · ${label}`, description: `${pl.days} day${pl.days > 1 ? "s" : ""} of Tebesa Plus`,
        payload: String(pay.id), currency: "XTR", prices: [{ label: `Tebesa Plus ${label}`, amount: stars }],
      });
      if (!res?.ok) {
        await e.db.from("payments").update({ status: "failed", note: String(res?.description ?? "") }).eq("id", pay.id);
        return json({ error: "invoice_failed" }, 502);
      }
      return json({ url: res.result, payment: pay.id });
    }

    if (action === "plus_popup") {
      const { data: sub } = await e.db.from("subscriptions").select("expires_at").eq("user_id", me.id).maybeSingle();
      const until = sub?.expires_at ?? null;
      if (!until || new Date(until).getTime() <= Date.now()) return json({ show: false, until: null });
      // Record it first (only one device/tab can win), then decide whether it's a new purchase.
      const { data: won } = await e.db.from("users").update({ plus_seen_until: until }).eq("id", me.id)
        .or(`plus_seen_until.is.null,plus_seen_until.lt."${until}"`).select("id");
      if (!won?.length) return json({ show: false, until });
      const { data: fresh } = await e.db.from("notifications").select("id").eq("user_id", me.id).eq("type", "gold")
        .ilike("body", "%active until%").gte("created_at", new Date(Date.now() - 2 * 86400000).toISOString()).limit(1);
      return json({ show: !!fresh?.length, until });
    }

    if (action === "likes_preview") {
      const [{ data: inc }, { data: mine }, { data: bl }] = await Promise.all([
        e.db.from("swipes").select("swiper,created_at").eq("target", me.id).eq("action", "like").order("created_at", { ascending: false }).limit(500),
        e.db.from("swipes").select("target").eq("swiper", me.id).limit(5000),
        e.db.from("blocks").select("blocker,blocked").or(`blocker.eq.${me.id},blocked.eq.${me.id}`),
      ]);
      const answered = new Set((mine ?? []).map((r: any) => r.target));
      const blocked = new Set((bl ?? []).map((b: any) => b.blocker === me.id ? b.blocked : b.blocker));
      let ids = (inc ?? []).map((r: any) => r.swiper).filter((id: string) => !answered.has(id) && !blocked.has(id));
      if (ids.length) {
        const { data: us } = await e.db.from("users").select("id,status").in("id", ids.slice(0, 500));
        const ok = new Set((us ?? []).filter((u: any) => !RESTRICTED.includes(u.status ?? "")).map((u: any) => u.id));
        ids = ids.filter((id: string) => ok.has(id));
      }
      const first = ids.slice(0, 12);
      const pic: Record<string, string> = {};
      if (first.length) {
        const { data: ph } = await e.db.from("photos").select("user_id,url,position").in("user_id", first).order("position");
        (ph ?? []).forEach((p: any) => { pic[p.user_id] ??= p.url; });
      }
      const budget = { left: 6 };   // at most 6 new thumbnails per call; the rest come next time (cached)
      const previews = [];
      for (const id of first) previews.push({ blur: pic[id] ? await blurOf(e, pic[id], budget) : null });
      return json({ count: ids.length, previews });
    }

    if (action === "privacy_get") return json({ read_receipts: me.read_receipts !== false, show_online: me.show_online !== false, height: me.height_cm ?? null });

    if (action === "profile_set") {
      const v = body.height;
      const n = v === null || v === "" || v === undefined ? null : Math.round(Number(v));
      if (n !== null && !(Number.isFinite(n) && n >= 120 && n <= 230)) return json({ error: "bad_height" }, 400);
      const { error } = await e.db.from("users").update({ height_cm: n }).eq("id", me.id);
      if (error) return json({ error: "save_failed" }, 500);
      return json({ height: n });
    }

    if (action === "heights") {
      const ids = (Array.isArray(body.ids) ? body.ids : []).filter((x: unknown) => typeof x === "string" && UUID.test(x)).slice(0, 100);
      if (!ids.length) return json({ heights: {} });
      const { data: us } = await e.db.from("users").select("id,height_cm,status").in("id", ids);
      const heights: Record<string, number> = {};
      for (const u of us ?? []) if (u.height_cm && !RESTRICTED.includes(u.status ?? "")) heights[u.id] = u.height_cm;
      return json({ heights });
    }

    // Card details the main deck doesn't send (religion, place, height), for the Discover card. Not for restricted users.
    if (action === "details") {
      const ids = (Array.isArray(body.ids) ? body.ids : []).filter((x: unknown) => typeof x === "string" && UUID.test(x)).slice(0, 100);
      if (!ids.length) return json({ details: {} });
      const { data: us } = await e.db.from("users").select("id,height_cm,religion,city,status").in("id", ids);
      const details: Record<string, { height: number | null; religion: string; city: string }> = {};
      for (const u of us ?? []) if (!RESTRICTED.includes(u.status ?? ""))
        details[u.id] = { height: u.height_cm ?? null, religion: u.religion ?? "", city: u.city ?? "" };
      return json({ details });
    }

    if (action === "privacy_set") {
      const patch: Record<string, boolean> = {};
      if (typeof body.read_receipts === "boolean") patch.read_receipts = body.read_receipts;
      if (typeof body.show_online === "boolean") patch.show_online = body.show_online;
      if (!Object.keys(patch).length) return json({ error: "nothing_to_change" }, 400);
      const { error } = await e.db.from("users").update(patch).eq("id", me.id);
      if (error) return json({ error: "save_failed" }, 500);
      return json({ read_receipts: patch.read_receipts ?? me.read_receipts !== false, show_online: patch.show_online ?? me.show_online !== false });
    }

    if (action === "presence") {
      e.db.from("users").update({ last_seen: new Date(now).toISOString() }).eq("id", me.id).then(() => {}, () => {});
      const ids = (Array.isArray(body.ids) ? body.ids : []).filter((x: unknown) => typeof x === "string" && UUID.test(x)).slice(0, 100);
      if (!ids.length) return json({ online: {} });
      const since = new Date(now - ONLINE_MS).toISOString();
      const [{ data: us }, { data: bl }] = await Promise.all([
        e.db.from("users").select("id,status,show_online,ghost_mode,last_seen").in("id", ids).gte("last_seen", since),
        e.db.from("blocks").select("blocker,blocked").or(`blocker.eq.${me.id},blocked.eq.${me.id}`),
      ]);
      const blocked = new Set((bl ?? []).map((b: any) => b.blocker === me.id ? b.blocked : b.blocker));
      const online: Record<string, true> = {};
      for (const u of us ?? []) {
        if (u.id === me.id || blocked.has(u.id) || RESTRICTED.includes(u.status ?? "")) continue;
        if (u.show_online === false || u.ghost_mode === true) continue;
        if (new Date(u.last_seen).getTime() >= now - ONLINE_MS) online[u.id] = true;
      }
      return json({ online });
    }

    if (action === "unmatch") {
      const target = String(body.target ?? "");
      if (!UUID.test(target) || target === me.id) return json({ error: "bad_target" }, 400);
      const [a, b] = [me.id, target].sort();
      const { data: m } = await e.db.from("matches").select("user_a").eq("user_a", a).eq("user_b", b).maybeSingle();
      const { data: mine } = await e.db.from("swipes").select("action,created_at").eq("swiper", me.id).eq("target", target).maybeSingle();
      if (!m && mine?.action !== "like") return json({ error: "not_matched" }, 404);
      const at = new Date(now).toISOString();
      // My like becomes a pass: the trigger on swipes removes the match and the like/match notices.
      const { error: sErr } = await e.db.from("swipes").upsert(
        { swiper: me.id, target, action: "pass", created_at: mine?.created_at ?? at }, { onConflict: "swiper,target" });
      if (sErr) return json({ error: "unmatch_failed" }, 500);
      await e.db.from("matches").delete().eq("user_a", a).eq("user_b", b);   // in case the trigger is missing
      const { error: uErr } = await e.db.from("unmatches").upsert({ user_a: a, user_b: b, by_user: me.id, created_at: at }, { onConflict: "user_a,user_b" });
      if (uErr) return json({ error: "unmatch_failed" }, 500);
      // The conversation disappears for both people.
      await e.db.from("chat_clears").upsert([
        { user_id: me.id, peer_id: target, cleared_at: at }, { user_id: target, peer_id: me.id, cleared_at: at },
      ], { onConflict: "user_id,peer_id" });
      await e.db.from("super_likes").delete().eq("sender", me.id).eq("target", target);
      await e.db.from("super_likes").delete().eq("sender", target).eq("target", me.id);
      return json({ ok: true });
    }

    if (action === "supers") {
      const { data: sl } = await e.db.from("super_likes").select("sender,created_at").eq("target", me.id)
        .order("created_at", { ascending: false }).limit(200);
      const senders = (sl ?? []).map((r: any) => r.sender);
      let pending = senders;
      if (senders.length) {   // drop people I already answered (liked or passed)
        const { data: done } = await e.db.from("swipes").select("target").eq("swiper", me.id).in("target", senders);
        const answered = new Set((done ?? []).map((r: any) => r.target));
        pending = senders.filter((s: string) => !answered.has(s));
      }
      // Profile cards of the people who super liked me (a super like shows who sent it, also to free members).
      const profiles: any[] = [];
      if (pending.length) {
        const [{ data: us }, { data: ph }, { data: bl }] = await Promise.all([
          e.db.from("users").select("id,name,birthday,city,bio,interests,status,height_cm").in("id", pending),
          e.db.from("photos").select("user_id,url,position").in("user_id", pending).order("position"),
          e.db.from("blocks").select("blocker,blocked").or(`blocker.eq.${me.id},blocked.eq.${me.id}`),
        ]);
        const blocked = new Set((bl ?? []).map((b: any) => b.blocker === me.id ? b.blocked : b.blocker));
        const pics: Record<string, string[]> = {};
        (ph ?? []).forEach((p: any) => { (pics[p.user_id] ??= []).push(p.url); });
        const byId: Record<string, any> = {};
        (us ?? []).forEach((u: any) => { byId[u.id] = u; });
        for (const id of pending) {
          const u = byId[id];
          if (!u || blocked.has(id) || RESTRICTED.includes(u.status ?? "")) continue;
          const age = u.birthday ? Math.floor((now - new Date(u.birthday).getTime()) / (365.25 * 86400000)) : null;
          const first = String(u.name ?? "Tebesa member").split(" ")[0];
          profiles.push({ id, name: age ? `${first}, ${age}` : first, image: pics[id]?.[0] ?? "", photos: pics[id] ?? [],
            bio: u.bio ?? "", interests: u.interests ?? [], distance: u.city ?? "", height: u.height_cm ?? null });
        }
      }
      return json({ ids: profiles.map((p) => p.id), profiles, ...(await superAllowance(e.db, me.id, now)) });
    }

    if (action === "superlike") {
      const target = String(body.target ?? "");
      if (!UUID.test(target) || target === me.id) return json({ error: "bad_target" }, 400);
      if (await blockedEither(e.db, me.id, target)) return json({ error: "blocked" }, 403);
      const { data: already } = await e.db.from("super_likes").select("sender").eq("sender", me.id).eq("target", target).maybeSingle();
      const allow = await superAllowance(e.db, me.id, now);
      if (already) return json({ ok: true, matched: false, left: allow.left, already: true });
      if (allow.left <= 0) return json({ error: "super_limit", left: 0, limit: allow.limit }, 429);
      const stop = await checkSwipe(e, me.id, target, true, now);
      if (stop) return stop;
      // The like itself goes through rapid-processor, so every like rule applies (eligibility, daily swipes, match).
      const r = await (e.fetchFn ?? fetch)(`${e.sbUrl}/functions/v1/rapid-processor`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${e.serviceKey}`, apikey: e.serviceKey },
        body: JSON.stringify({ action: "swipe", target, dir: "like", initData: await mintInitData(tid, e.botToken) }),
      });
      const out: any = await r.json().catch(() => ({}));
      if (!r.ok || !out?.ok) return json({ error: out?.error ?? "superlike_failed", ...(out?.resetAt ? { resetAt: out.resetAt } : {}) }, r.ok ? 500 : r.status);
      const { error: insErr } = await e.db.from("super_likes").insert({ sender: me.id, target, created_at: new Date(now).toISOString() });
      if (insErr && String(insErr.code) !== "23505") return json({ error: "superlike_failed" }, 500);
      if (!out.matched) {   // a match already sends its own Telegram message
        const { data: other } = await e.db.from("users").select("telegram_id").eq("id", target).maybeSingle();
        await tgSend(e, Number(other?.telegram_id), `⭐ ${String(me.name ?? "Someone").split(" ")[0]} super liked you on Tebesa! Open Tebesa to see who.`);
      }
      return json({ ok: true, matched: !!out.matched, left: allow.left - 1 });
    }

    return json({ error: "unknown_action" }, 400);
  } catch (err) {
    console.error("social error", err);
    return json({ error: "server_error" }, 500);
  }
}
