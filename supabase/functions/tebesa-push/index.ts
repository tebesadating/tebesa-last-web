// Supabase Edge Function: tebesa-push — instant Android notifications through Firebase Cloud Messaging (FCM).
// New function (2026-12-20); rapid-processor, tebesa-chat and the old app are not changed.
//
// How it works: the push carries NO message text. It only wakes the Tebesa Android app, which then runs its usual
// check (same as the 15-minute background check) and shows the notification in the user's language and settings.
//
// Actions (POST JSON { action, ... }):
//   register   { session, token }  -> { ok }  saves this phone's FCM token for the signed-in user (public.push_tokens)
//   unregister { session, token }  -> { ok }  forgets it (sign out)
//   wake       { nonce, user }     -> { sent } called by the database (triggers on messages / notifications) with a
//                                     one-time nonce from public.cron_nonces (no shared secret needed)
//
// Secret (Supabase > Edge Functions > Secrets): FCM_SERVICE_ACCOUNT = the whole service-account JSON from Firebase.
// Without it, wake answers { sent: 0, reason: "not_configured" } and phones keep the 15-minute check.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha256hex = async (s: string) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
const b64url = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b instanceof Uint8Array ? b : new Uint8Array(b)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

/** Signed-in user's id (uuid) from a tebesa-gateway session, or null. */
async function sessionUserId(token: unknown): Promise<string | null> {
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) return null;
  const { data: s } = await db.from("app_sessions").select("telegram_id,expires_at,revoked_at").eq("token_hash", await sha256hex(token)).maybeSingle();
  if (!s || s.revoked_at || new Date(s.expires_at).getTime() <= Date.now()) return null;
  const { data: u } = await db.from("users").select("id").eq("telegram_id", s.telegram_id).maybeSingle();
  return u?.id ?? null;
}

// ---- Google access token for FCM (service-account JWT, cached ~50 min) ----
let cached: { token: string; until: number; project: string } | null = null;
async function fcmAuth(): Promise<{ token: string; project: string } | null> {
  if (cached && cached.until > Date.now()) return cached;
  const raw = Deno.env.get("FCM_SERVICE_ACCOUNT");
  if (!raw) return null;
  const sa = JSON.parse(raw);
  const pem = String(sa.private_key).replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(enc.encode(JSON.stringify({ alg: "RS256", typ: "JWT" })));
  const claim = b64url(enc.encode(JSON.stringify({
    iss: sa.client_email, scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600,
  })));
  const sig = b64url(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, enc.encode(`${head}.${claim}`)));
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${head}.${claim}.${sig}` }),
  });
  const j = await r.json();
  if (!j.access_token) throw new Error("fcm_auth_failed");
  cached = { token: j.access_token, until: Date.now() + 50 * 60_000, project: sa.project_id };
  return cached;
}

async function wake(userId: string): Promise<{ sent: number; reason?: string }> {
  const { data: rows } = await db.from("push_tokens").select("token").eq("user_id", userId);
  if (!rows?.length) return { sent: 0 };
  const auth = await fcmAuth();
  if (!auth) return { sent: 0, reason: "not_configured" };
  let sent = 0;
  for (const { token } of rows) {
    const r = await fetch(`https://fcm.googleapis.com/v1/projects/${auth.project}/messages:send`, {
      method: "POST", headers: { Authorization: `Bearer ${auth.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ message: { token, data: { t: "wake" }, android: { priority: "HIGH", ttl: "3600s", collapse_key: "wake" } } }),
    });
    if (r.ok) { sent++; continue; }
    const err = await r.text();
    // The app was uninstalled or the token changed: forget it.
    if (r.status === 404 || /UNREGISTERED|INVALID_ARGUMENT/.test(err)) await db.from("push_tokens").delete().eq("token", token);
  }
  return { sent };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  let body: any;
  try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400); }
  try {
    switch (body.action) {
      case "register": case "unregister": {
        const uid = await sessionUserId(body.session);
        if (!uid) return json({ error: "unauthorized" }, 401);
        const token = String(body.token ?? "");
        if (token.length < 20 || token.length > 4096) return json({ error: "bad_token" }, 400);
        if (body.action === "register") {
          await db.from("push_tokens").upsert({ token, user_id: uid, updated_at: new Date().toISOString() });
        } else {
          await db.from("push_tokens").delete().eq("token", token).eq("user_id", uid);
        }
        return json({ ok: true });
      }
      case "wake": {
        const nonce = String(body.nonce ?? "");
        if (!/^[a-f0-9]{48}$/.test(nonce)) return json({ error: "unauthorized" }, 401);
        const { data: used } = await db.from("cron_nonces").delete().eq("nonce", nonce)
          .gte("created_at", new Date(Date.now() - 10 * 60_000).toISOString()).select("nonce");
        if (!used?.length) return json({ error: "unauthorized" }, 401);
        const user = String(body.user ?? "");
        if (!/^[0-9a-f-]{36}$/.test(user)) return json({ error: "bad_user" }, 400);
        return json(await wake(user));
      }
      default: return json({ error: "unknown_action" }, 400);
    }
  } catch (e) {
    console.error("tebesa-push", body?.action, String(e));
    return json({ error: "server_error" }, 500);
  }
});
