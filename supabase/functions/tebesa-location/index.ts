// Supabase Edge Function: tebesa-location  (NEW, does not change any existing function or table)
//
// Saves where a person roughly is, so Discover can show "X km away" and the apps can filter by distance.
// The columns users.lat / users.lng already exist, and rapid-processor already uses them (distance text +
// nearest-first order). Until now nothing wrote them for real users.
//
// Actions (POST JSON), signed in EITHER with Telegram Mini App initData OR with an app/website session
// from tebesa-gateway (so the gateway itself does not have to change):
//   set    { lat, lng }   -> { ok, lat, lng }      stored rounded to 0.01 degree (about 1 km)
//   clear                 -> { ok }                location off: distance is no longer shown or used
//
// Privacy rules:
//  - Only a rounded position is stored (2 decimals, about 1.1 km). The exact GPS never leaves this function.
//  - Other people only ever get "N km away" (at least 1 km) from rapid-processor, never coordinates.
//  - At most 12 changes an hour per person (slows down "fake my position and measure" attacks).
//
// Deploy: verify_jwt = false (it checks Telegram / session itself, like tebesa-gateway).
// Rollback: delete this function. Optionally `update users set lat = null, lng = null where telegram_id < 9000000000;`
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const BOT_TOKEN = Deno.env.get("BOT_TOKEN") ?? "";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

Deno.serve((req) => handle(req, { db, botToken: BOT_TOKEN }));

// ---------------------------------------------------------------------------------------------------------
// Everything below is plain Web APIs, so it can be tested without Deno (see test-location.mjs).
// ---------------------------------------------------------------------------------------------------------
export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const enc = new TextEncoder();
const hex = (u: Uint8Array) => [...u].map((b) => b.toString(16).padStart(2, "0")).join("");
async function hmac(key: ArrayBuffer | Uint8Array, msg: string) {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
const sha256hex = async (s: string) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s))));
function safeEq(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** Telegram Mini App initData (24 h), same check as the other functions. Returns the Telegram id or 0. */
async function miniAppUser(initData: string, botToken: string): Promise<number> {
  const p = new URLSearchParams(initData);
  const hash = p.get("hash");
  if (!hash || !botToken || !p.has("user")) return 0;
  p.delete("hash");
  const dcs = [...p.entries()].map(([k, v]) => `${k}=${v}`).sort().join("\n");
  const secret = await hmac(enc.encode("WebAppData"), botToken);
  if (!safeEq(hex(await hmac(secret, dcs)), hash)) return 0;
  const age = Date.now() / 1000 - Number(p.get("auth_date") ?? 0);
  if (!Number.isFinite(age) || age > 86400 || age < -30) return 0;
  try { const id = JSON.parse(p.get("user") ?? "null")?.id; return Number.isSafeInteger(id) && id > 0 ? id : 0; } catch { return 0; }
}

/** An app/website session from tebesa-gateway (read only: the gateway keeps managing expiry). */
async function sessionUser(db: any, token: string): Promise<number> {
  if (!/^[a-f0-9]{64}$/.test(token)) return 0;
  const { data: s } = await db.from("app_sessions").select("telegram_id,expires_at,revoked_at")
    .eq("token_hash", await sha256hex(token)).maybeSingle();
  if (!s || s.revoked_at || new Date(s.expires_at).getTime() <= Date.now()) return 0;
  return Number(s.telegram_id) || 0;
}

const hits = new Map<string, { n: number; reset: number }>();
function limited(key: string, max: number, windowMs: number) {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
  const h = hits.get(key);
  if (!h || h.reset <= now) { hits.set(key, { n: 1, reset: now + windowMs }); return false; }
  return ++h.n > max;
}

/** 2 decimals = about 1.1 km. */
export const roundCoord = (v: number) => Math.round(v * 100) / 100;

export async function handle(req: Request, env: { db: any; botToken: string }): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "post_only" }, 405);
  try {
    let body: any;
    try { body = JSON.parse(await req.text()); } catch { return json({ error: "bad_json" }, 400); }
    if (!body || typeof body !== "object") return json({ error: "bad_request" }, 400);

    let tid = 0;
    if (typeof body.session === "string" && body.session) tid = await sessionUser(env.db, body.session);
    else if (typeof body.initData === "string") tid = await miniAppUser(body.initData, env.botToken);
    if (!tid) return json({ error: "unauthorized" }, 401);

    const { data: me } = await env.db.from("users").select("id,status").eq("telegram_id", tid).maybeSingle();
    if (!me) return json({ error: "no_profile" }, 403);
    if (["banned", "deleted", "suspended"].includes(me.status ?? "")) return json({ error: "account_restricted" }, 403);

    if (body.action === "clear") {
      const { error } = await env.db.from("users").update({ lat: null, lng: null }).eq("id", me.id);
      if (error) return json({ error: "save_failed" }, 500);
      return json({ ok: true });
    }

    if (body.action === "set") {
      const lat = Number(body.lat), lng = Number(body.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) {
        return json({ error: "bad_location" }, 400);
      }
      if (limited("loc:" + tid, 12, 3600_000)) return json({ error: "rate_limited" }, 429);
      const row = { lat: roundCoord(lat), lng: roundCoord(lng) };
      const { error } = await env.db.from("users").update(row).eq("id", me.id);
      if (error) return json({ error: "save_failed" }, 500);
      return json({ ok: true, ...row });
    }

    return json({ error: "unknown_action" }, 400);
  } catch (e) {
    console.error("location error", e);
    return json({ error: "server_error" }, 500);
  }
}
