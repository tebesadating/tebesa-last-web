// Supabase Edge Function: tebesa-mod
// Admin moderation for Tebesa: receipts, users, reports, suspend/ban, verification, photos, prices, audit log.
// The main app function (rapid-processor) is not changed. Deploy with verify_jwt = false (own auth below).
// Who may call it: a Telegram account listed in ADMIN_TELEGRAM_IDS, signed in with
//   - Telegram Mini App initData (admin panel opened from the bot), or
//   - a tebesa-gateway session token (admin panel on the web, Telegram code login).
// One public action for any signed-in user: "verified" { ids } -> which of these profiles have the verified badge.
// Every admin change is written to the admin_audit table.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const BOT_TOKEN = Deno.env.get("BOT_TOKEN") ?? "";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const ADMINS = (Deno.env.get("ADMIN_TELEGRAM_IDS") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
const isAdmin = (tid: number | string) => ADMINS.includes(String(tid));
const FREE_DAILY_SWIPES = Number(Deno.env.get("FREE_DAILY_SWIPES") ?? "20");

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => {
  if (s >= 500) console.error("server error:", (b as any)?.error ?? "");
  if (s >= 500 && b && typeof (b as any).error === "string") b = { ...(b as any), error: String((b as any).error).split(":")[0].slice(0, 40) };
  return new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
};

const enc = new TextEncoder();
async function hmac(key: ArrayBuffer | Uint8Array, msg: string) {
  const k = await crypto.subtle.importKey("raw", key as BufferSource, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
const hex = (u: Uint8Array) => [...u].map((b) => b.toString(16).padStart(2, "0")).join("");
function safeEq(a: string, b: string) {
  const x = enc.encode(a), y = enc.encode(b);
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return d === 0;
}
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);
const age = (d: string | null) => (d ? Math.floor((Date.now() - new Date(d).getTime()) / 31557600000) : null);

// Telegram Mini App initData (24 h). Same check as rapid-processor.
async function tgUserId(initData: string): Promise<number | null> {
  const p = new URLSearchParams(initData);
  const hash = p.get("hash");
  if (!hash || !BOT_TOKEN) return null;
  p.delete("hash");
  if (!p.has("user")) return null;
  const dcs = [...p.entries()].map(([k, v]) => `${k}=${v}`).sort().join("\n");
  const secret = await hmac(enc.encode("WebAppData"), BOT_TOKEN);
  if (!safeEq(hex(await hmac(secret, dcs)), hash)) return null;
  const authDate = Number(p.get("auth_date") ?? 0), ageS = Date.now() / 1000 - authDate;
  if (!Number.isFinite(authDate) || authDate <= 0 || ageS > 86400 || ageS < -30) return null;
  try {
    const id = JSON.parse(p.get("user") ?? "null")?.id;
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  } catch { return null; }
}
// tebesa-gateway session (only a SHA-256 hash of the token is stored).
async function sessionUserId(token: string): Promise<number | null> {
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const h = hex(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(token))));
  const { data: s } = await db.from("app_sessions").select("telegram_id,expires_at,revoked_at").eq("token_hash", h).maybeSingle();
  if (!s || s.revoked_at || new Date(s.expires_at).getTime() <= Date.now()) return null;
  return Number(s.telegram_id);
}

// Burst limiter per instance.
const hits = new Map<string, { n: number; reset: number }>();
function limited(key: string, max: number, windowMs: number) {
  const now = Date.now(), h = hits.get(key);
  if (!h || h.reset <= now) { if (hits.size > 5000) hits.clear(); hits.set(key, { n: 1, reset: now + windowMs }); return false; }
  return ++h.n > max;
}

async function tg(method: string, body: unknown) {
  const r = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  return await r.json();
}
// Same as rapid-processor: in-app notification + Telegram message.
async function notifyUser(userId: string, type: string, text: string) {
  await db.from("notifications").insert({ user_id: userId, type, body: text, read: false });
  const { data: u } = await db.from("users").select("telegram_id").eq("id", userId).maybeSingle();
  if (u?.telegram_id && BOT_TOKEN) tg("sendMessage", { chat_id: u.telegram_id, text }).catch(() => {});
}
// Same as rapid-processor grantGold(): adds days on top of the current expiry.
async function grantGold(userId: string, days: number) {
  const { data } = await db.from("subscriptions").select("expires_at").eq("user_id", userId).maybeSingle();
  const cur = data?.expires_at ? new Date(data.expires_at).getTime() : 0;
  const expires = new Date(Math.max(cur, Date.now()) + days * 86400000).toISOString();
  const { error } = await db.from("subscriptions").upsert(
    { user_id: userId, expires_at: expires, reminded: false, expired_notified: false }, { onConflict: "user_id" });
  if (error) throw new Error("grant_failed: " + error.message);
  return expires;
}
const RULE_DEFAULTS = { free_swipes: 20, free_likes: 8, plus_swipes: 40, plus_likes: 15 };   // same as tebesa-social
async function audit(adminTid: number, act: string, target: unknown, detail: unknown = "") {
  try {
    const { error } = await db.from("admin_audit").insert({
      admin_tid: adminTid, action: act.slice(0, 60), target: String(target ?? "").slice(0, 200), detail: String(detail ?? "").slice(0, 500),
    });
    if (error) console.error("audit insert failed", error.message);
  } catch (e) { console.error("audit failed", e); }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "post_only" }, 405);
  try {
    const raw = await req.text();
    if (raw.length > 100_000) return json({ error: "payload_too_large" }, 413);
    let body: any;
    try { body = JSON.parse(raw); } catch { return json({ error: "bad_json" }, 400); }
    if (!body || typeof body !== "object") return json({ error: "bad_request" }, 400);
    const action = String(body.action ?? "");
    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "?";

    const tid = typeof body.session === "string" && body.session
      ? await sessionUserId(body.session)
      : await tgUserId(typeof body.initData === "string" ? body.initData : "");
    if (!tid) {
      if (limited("bad:" + ip, 30, 60_000)) return json({ error: "rate_limited" }, 429);
      return json({ error: "unauthorized" }, 401);
    }
    if (limited("u:" + tid, 240, 60_000)) return json({ error: "rate_limited" }, 429);
    const tgu = { id: tid };

    // Public: which of these profiles are verified (for the check mark in the apps).
    if (action === "verified") {
      const ids = (Array.isArray(body.ids) ? body.ids : []).filter(isUuid).slice(0, 200);
      if (!ids.length) return json({ ids: [] });
      const { data } = await db.from("users").select("id").in("id", ids).not("verified_at", "is", null);
      return json({ ids: (data ?? []).map((u: any) => u.id) });
    }

    if (!action.startsWith("admin_")) return json({ error: "unknown_action" }, 400);
    if (!isAdmin(tid)) return json({ error: "forbidden" }, 403);

      // ===== Moderation (added 2026-12-13). Every change is written to admin_audit. =====
      const who = async (userId: string) => {
        const { data } = await db.from("users").select("name,telegram_id").eq("id", userId).maybeSingle();
        return data ? `${data.name ?? "?"} (${data.telegram_id})` : String(userId);
      };
      const firstPhotos = async (ids: string[]) => {
        const out: Record<string, string> = {};
        if (!ids.length) return out;
        const { data } = await db.from("photos").select("user_id,url,position").in("user_id", ids).order("position");
        (data ?? []).forEach((p: any) => { out[p.user_id] ??= p.url; });
        return out;
      };
      const goldSet = async (ids: string[]) => {
        if (!ids.length) return new Map<string, string>();
        const { data } = await db.from("subscriptions").select("user_id,expires_at").in("user_id", ids)
          .gt("expires_at", new Date().toISOString());
        return new Map((data ?? []).map((s: any) => [s.user_id, s.expires_at]));
      };
      const findUser = async () => {
        const sel = "id,telegram_id,name,status";
        if (isUuid(body.user_id)) return (await db.from("users").select(sel).eq("id", body.user_id).maybeSingle()).data;
        if (Number.isSafeInteger(body.telegram_id)) return (await db.from("users").select(sel).eq("telegram_id", body.telegram_id).maybeSingle()).data;
        return null;
      };
      const tgSay = (tid: unknown, text: string) => {
        if (tid && BOT_TOKEN && Number(tid) < 4.5e15) tg("sendMessage", { chat_id: tid, text }).catch(() => {});
      };
      // Active / suspended (for `days`) / banned. Banned accounts are also signed out of the app and website.
      const setStatus = async (u: any, status: string, days: number, reason: string) => {
        const until = status === "suspended" ? new Date(Date.now() + days * 86400000).toISOString() : null;
        const { error } = await db.from("users")
          .update({ status, suspended_until: until, status_reason: status === "active" ? null : (reason || null) }).eq("id", u.id);
        if (error) throw new Error("db_status: " + error.message);
        if (status === "banned") {
          await db.from("app_sessions").update({ revoked_at: new Date().toISOString() })
            .eq("telegram_id", u.telegram_id).is("revoked_at", null);
          tgSay(u.telegram_id, "Your Tebesa account has been closed for breaking our community rules. If you think this is a mistake, contact @tebesaadmin.");
        } else if (status === "suspended") {
          tgSay(u.telegram_id, `Your Tebesa account is suspended until ${until!.slice(0, 10)}${reason ? " (" + reason + ")" : ""}. If you think this is a mistake, contact @tebesaadmin.`);
        } else {
          tgSay(u.telegram_id, "Your Tebesa account is active again. Welcome back!");
        }
        return until;
      };
      const daysOf = (v: unknown) => Math.min(Math.max(Math.floor(Number(v)) || 0, 1), 365);
      const clean = (v: unknown, n: number) => String(v ?? "").replace(/[\u0000-\u001F]/g, " ").trim().slice(0, n);

      // Reports from users, open or resolved, with both people.
      if (action === "admin_reports") {
        const st = body.status === "resolved" ? "resolved" : "open";
        const { data: rows, error } = await db.from("reports")
          .select("id,reporter,reported,reason,details,created_at,status,outcome,note,resolved_at")
          .eq("status", st).order("created_at", { ascending: false }).limit(100);
        if (error) return json({ error: "db_reports: " + error.message }, 500);
        const ids = [...new Set((rows ?? []).flatMap((r: any) => [r.reporter, r.reported]).filter(Boolean))] as string[];
        const { data: us } = ids.length
          ? await db.from("users").select("id,name,telegram_id,status,city,gender,birthday,verified_at").in("id", ids)
          : { data: [] as any[] };
        const byId = new Map((us ?? []).map((u: any) => [u.id, u]));
        const reportedIds = [...new Set((rows ?? []).map((r: any) => r.reported))] as string[];
        const img = await firstPhotos(reportedIds);
        const totals: Record<string, number> = {};
        if (reportedIds.length) {
          const { data: all } = await db.from("reports").select("reported").in("reported", reportedIds);
          (all ?? []).forEach((r: any) => { totals[r.reported] = (totals[r.reported] ?? 0) + 1; });
        }
        const person = (id: string) => {
          const u: any = id ? byId.get(id) : null;
          return u ? { id: u.id, name: u.name ?? "?", telegram_id: u.telegram_id, status: u.status ?? "active", city: u.city ?? "",
            gender: u.gender ?? "", age: age(u.birthday), verified: !!u.verified_at, image: img[u.id] ?? "" } : null;
        };
        const items = (rows ?? []).map((r: any) => ({
          id: r.id, at: r.created_at, reason: r.reason ?? "", details: r.details ?? "", status: r.status,
          outcome: r.outcome, note: r.note, resolved_at: r.resolved_at,
          reported: { ...(person(r.reported) ?? { id: r.reported, name: "Deleted account" }), reports_total: totals[r.reported] ?? 1 },
          reporter: person(r.reporter),
        }));
        const counts: Record<string, number> = {};
        for (const k of ["open", "resolved"]) {
          const { count } = await db.from("reports").select("id", { count: "exact", head: true }).eq("status", k);
          counts[k] = count ?? 0;
        }
        return json({ items, counts, status: st });
      }

      // Close a report: dismiss (this report only), or warn / suspend / ban (closes every open report about that person).
      if (action === "admin_report_close") {
        if (!isUuid(body.report)) return json({ error: "bad_report" }, 400);
        const outcome = String(body.outcome ?? "");
        if (!["dismiss", "warn", "suspend", "ban"].includes(outcome)) return json({ error: "bad_outcome" }, 400);
        const note = clean(body.note, 300), days = daysOf(body.days ?? 7);
        const { data: rep } = await db.from("reports").select("id,reported,status").eq("id", body.report).maybeSingle();
        if (!rep) return json({ error: "not_found" }, 404);
        if (rep.status !== "open") return json({ error: "already_processed" }, 409);
        const { data: target } = await db.from("users").select("id,telegram_id,name").eq("id", rep.reported).maybeSingle();
        if ((outcome === "suspend" || outcome === "ban") && !target) return json({ error: "user_not_found" }, 404);
        if (target && outcome !== "dismiss" && isAdmin(target.telegram_id)) return json({ error: "cannot_restrict_admin" }, 400);
        if (outcome === "suspend") await setStatus(target, "suspended", days, note);
        if (outcome === "ban") await setStatus(target, "banned", 0, note);
        if (outcome === "warn" && target) {
          await notifyUser(target.id, "system", "⚠️ A message from the Tebesa team: " + (note || "please follow our community rules.") + " If it happens again, your account may be suspended.");
        }
        const label = { dismiss: "Dismissed", warn: "Warned", suspend: `Suspended ${days} day${days > 1 ? "s" : ""}`, ban: "Banned" }[outcome]!;
        let q = db.from("reports").update({ status: "resolved", resolved_at: new Date().toISOString(), resolved_by: tgu.id, outcome: label, note: note || null })
          .eq("status", "open");
        q = outcome === "dismiss" ? q.eq("id", rep.id) : q.eq("reported", rep.reported);
        const { data: closed, error: cErr } = await q.select("id");
        if (cErr) return json({ error: "db_reports: " + cErr.message }, 500);
        await audit(tgu.id, label === "Dismissed" ? "Dismissed report" : label.split(" ")[0] + " user", target ? await who(target.id) : rep.reported,
          [`report ${rep.id}`, note].filter(Boolean).join(" · "));
        return json({ ok: true, outcome: label, closed: closed?.length ?? 0 });
      }

      // Users list with search and filters: all / plus / verified / reported / restricted.
      if (action === "admin_users") {
        const lim = Math.min(Math.max(Math.floor(Number(body.limit)) || 100, 1), 200);
        const qtext = clean(body.q, 60), filter = String(body.filter ?? "all");
        let q = db.from("users").select("id,telegram_id,telegram_username,name,gender,city,birthday,status,verified_at,created_at,suspended_until")
          .order("created_at", { ascending: false }).limit(lim);
        if (/^\d{3,18}$/.test(qtext)) q = q.eq("telegram_id", Number(qtext));
        else if (qtext) q = q.ilike("name", `%${qtext.replace(/[\\%_]/g, (m) => "\\" + m)}%`);
        if (filter === "verified") q = q.not("verified_at", "is", null);
        if (filter === "restricted") q = q.in("status", ["suspended", "banned"]);
        if (filter === "reported") {
          const { data: rs } = await db.from("reports").select("reported").eq("status", "open").limit(1000);
          const rids = [...new Set((rs ?? []).map((r: any) => r.reported))];
          if (!rids.length) return json({ users: [], total: 0 });
          q = q.in("id", rids);
        }
        if (filter === "plus") {
          const { data: ss } = await db.from("subscriptions").select("user_id").gt("expires_at", new Date().toISOString()).limit(1000);
          const sids = (ss ?? []).map((s: any) => s.user_id);
          if (!sids.length) return json({ users: [], total: 0 });
          q = q.in("id", sids);
        }
        const { data: rows, error } = await q;
        if (error) return json({ error: "db_users: " + error.message }, 500);
        const ids = (rows ?? []).map((u: any) => u.id);
        const [img, gold] = await Promise.all([firstPhotos(ids), goldSet(ids)]);
        const repCount: Record<string, number> = {};
        if (ids.length) {
          const { data: rs } = await db.from("reports").select("reported").in("reported", ids);
          (rs ?? []).forEach((r: any) => { repCount[r.reported] = (repCount[r.reported] ?? 0) + 1; });
        }
        const { count: total } = await db.from("users").select("id", { count: "exact", head: true });
        return json({
          total: total ?? 0,
          users: (rows ?? []).map((u: any) => ({
            id: u.id, telegram_id: u.telegram_id, username: u.telegram_username ?? "", name: u.name ?? "?", gender: u.gender ?? "",
            city: u.city ?? "", age: age(u.birthday), status: u.status ?? "active", suspended_until: u.suspended_until,
            verified: !!u.verified_at, at: u.created_at, image: img[u.id] ?? "", plus_until: gold.get(u.id) ?? null, reports: repCount[u.id] ?? 0,
          })),
        });
      }

      // One user, everything the panel shows in the side drawer.
      if (action === "admin_user") {
        if (!isUuid(body.user_id)) return json({ error: "bad_user" }, 400);
        const { data: u } = await db.from("users")
          .select("id,telegram_id,telegram_username,name,birthday,gender,interested_in,city,country,religion,bio,status,status_reason,suspended_until,verified_at,created_at,last_seen")
          .eq("id", body.user_id).maybeSingle();
        if (!u) return json({ error: "user_not_found" }, 404);
        const [{ data: ph }, { data: sub }, { data: reps }, { data: pays }, { data: em }, { count: likes }, { count: liked }] = await Promise.all([
          db.from("photos").select("id,url,position").eq("user_id", u.id).order("position"),
          db.from("subscriptions").select("expires_at").eq("user_id", u.id).maybeSingle(),
          db.from("reports").select("id,reason,created_at,status,outcome,reporter").eq("reported", u.id).order("created_at", { ascending: false }).limit(20),
          db.from("payments").select("id,plan_id,amount,currency,status,method,created_at").eq("user_id", u.id).order("created_at", { ascending: false }).limit(20),
          db.from("email_identities").select("email").eq("telegram_id", u.telegram_id).maybeSingle(),
          db.from("swipes").select("swiper", { count: "exact", head: true }).eq("target", u.id).eq("action", "like"),
          db.from("swipes").select("target", { count: "exact", head: true }).eq("swiper", u.id).eq("action", "like"),
        ]);
        const plusUntil = sub?.expires_at && Date.parse(sub.expires_at) > Date.now() ? sub.expires_at : null;
        return json({
          user: {
            id: u.id, telegram_id: u.telegram_id, username: u.telegram_username ?? "", name: u.name ?? "?", age: age(u.birthday),
            gender: u.gender ?? "", interested_in: u.interested_in ?? "", city: u.city ?? "", country: u.country ?? "", religion: u.religion ?? "",
            bio: u.bio ?? "", status: u.status ?? "active", status_reason: u.status_reason, suspended_until: u.suspended_until,
            verified: !!u.verified_at, verified_at: u.verified_at, at: u.created_at, last_seen: u.last_seen, email: em?.email ?? null,
            plus_until: plusUntil, likes_received: likes ?? 0, likes_sent: liked ?? 0, is_admin: isAdmin(u.telegram_id),
          },
          photos: ph ?? [], reports: reps ?? [], payments: pays ?? [],
        });
      }

      // Suspend for N days, ban, or make active again.
      if (action === "admin_set_status") {
        const status = String(body.status ?? "");
        if (!["active", "suspended", "banned"].includes(status)) return json({ error: "bad_status" }, 400);
        const u = await findUser();
        if (!u) return json({ error: "user_not_found" }, 404);
        if (status !== "active" && isAdmin(u.telegram_id)) return json({ error: "cannot_restrict_admin" }, 400);
        const days = daysOf(body.days ?? 7), reason = clean(body.reason, 300);
        const until = await setStatus(u, status, days, reason);
        await audit(tgu.id, status === "active" ? "Restored account" : status === "banned" ? "Banned user" : "Suspended user",
          `${u.name ?? "?"} (${u.telegram_id})`, [status === "suspended" ? `${days} days` : "", reason].filter(Boolean).join(" · "));
        return json({ ok: true, status, suspended_until: until });
      }

      // Verified badge on / off.
      if (action === "admin_verify") {
        const u = await findUser();
        if (!u) return json({ error: "user_not_found" }, 404);
        const on = body.verified !== false;
        const { error } = await db.from("users")
          .update({ verified_at: on ? new Date().toISOString() : null, verified_by: on ? tgu.id : null }).eq("id", u.id);
        if (error) return json({ error: "db_verify: " + error.message }, 500);
        if (on) await notifyUser(u.id, "system", "✅ Your Tebesa profile is now verified. People will see a check mark next to your name.");
        await audit(tgu.id, on ? "Verified user" : "Removed verified badge", `${u.name ?? "?"} (${u.telegram_id})`);
        return json({ ok: true, verified: on });
      }

      // Profiles waiting for a check: not verified yet, active, with photos. Newest first.
      if (action === "admin_verify_queue") {
        const { data: rows, error } = await db.from("users")
          .select("id,telegram_id,name,gender,city,birthday,bio,created_at")
          .is("verified_at", null).eq("status", "active").order("created_at", { ascending: false }).limit(150);
        if (error) return json({ error: "db_queue: " + error.message }, 500);
        const ids = (rows ?? []).map((u: any) => u.id);
        const photos: Record<string, any[]> = {};
        if (ids.length) {
          const { data: ph } = await db.from("photos").select("id,user_id,url,position").in("user_id", ids).order("position");
          (ph ?? []).forEach((p: any) => (photos[p.user_id] ??= []).push({ id: p.id, url: p.url }));
        }
        const items = (rows ?? []).filter((u: any) => photos[u.id]?.length).slice(0, 60).map((u: any) => ({
          id: u.id, telegram_id: u.telegram_id, name: u.name ?? "?", gender: u.gender ?? "", city: u.city ?? "", age: age(u.birthday),
          bio: u.bio ?? "", at: u.created_at, photos: photos[u.id],
        }));
        const { data: done } = await db.from("users").select("id,name,verified_at").not("verified_at", "is", null)
          .order("verified_at", { ascending: false }).limit(20);
        const { count: verified } = await db.from("users").select("id", { count: "exact", head: true }).not("verified_at", "is", null);
        return json({ items, recent: done ?? [], verified: verified ?? 0 });
      }

      // Remove one photo that breaks the rules. The person is told why.
      if (action === "admin_photo_remove") {
        if (!isUuid(body.photo_id)) return json({ error: "bad_photo" }, 400);
        const reason = clean(body.reason, 200) || "it breaks our photo rules";
        const { data: p } = await db.from("photos").select("id,user_id,url").eq("id", body.photo_id).maybeSingle();
        if (!p) return json({ error: "not_found" }, 404);
        const { error } = await db.from("photos").delete().eq("id", p.id);
        if (error) return json({ error: "db_photo: " + error.message }, 500);
        const path = String(p.url ?? "").split("/storage/v1/object/public/photos/")[1];
        if (path) db.storage.from("photos").remove([decodeURIComponent(path.split("?")[0])]).catch(() => {});
        await notifyUser(p.user_id, "system", `One of your Tebesa photos was removed because ${reason}. Please add a clear photo of yourself.`);
        await audit(tgu.id, "Removed photo", await who(p.user_id), reason);
        return json({ ok: true });
      }

      // Admin-only: a real Telegram Stars payment for 1 Star that gives the admin 1 day of Plus, to test the whole
      // Stars flow cheaply. Uses the hidden plan "admin_test" (inactive, so nobody else can buy it). tebesa-pay
      // checks and approves it exactly like a normal Stars purchase.
      if (action === "admin_stars_test") {
        const { data: me } = await db.from("users").select("id").eq("telegram_id", tgu.id).maybeSingle();
        if (!me) return json({ error: "no_profile" }, 403);
        const { data: pl } = await db.from("plans").select("id,days,price_stars").eq("id", "admin_test").maybeSingle();
        if (!pl) return json({ error: "test_plan_missing" }, 500);
        const { data: pay, error: pErr } = await db.from("payments").insert({
          user_id: me.id, plan_id: pl.id, method: "stars", amount: pl.price_stars, currency: "XTR", status: "pending", note: "admin test",
        }).select("id").single();
        if (pErr) return json({ error: "db_payments: " + pErr.message }, 500);
        const res: any = await tg("createInvoiceLink", {
          title: "Tebesa Plus · Admin test",
          description: "Test payment: 1 day of Tebesa Plus for 1 Star (admins only).",
          payload: String(pay.id), currency: "XTR",
          prices: [{ label: "Plus 1 day (test)", amount: pl.price_stars }],
        });
        if (!res?.ok) {
          await db.from("payments").update({ status: "failed", note: "admin test: " + String(res?.description ?? "") }).eq("id", pay.id);
          return json({ error: "invoice_failed: " + String(res?.description ?? "") }, 502);
        }
        await audit(tgu.id, "Started Stars test payment", "1 Star", String(pay.id));
        return json({ url: res.result, payment: pay.id, stars: pl.price_stars, days: pl.days });
      }

      // Prices (plans table) and fixed limits. The hidden test plan is left out.
      if (action === "admin_settings") {
        const { data: plans, error } = await db.from("plans").select("id,days,price_etb,price_stars,active").neq("id", "admin_test").order("days");
        if (error) return json({ error: "db_plans: " + error.message }, 500);
        const { data: auto } = await db.from("app_settings").select("value,updated_at,updated_by").eq("key", "telebirr_auto_approve").maybeSingle();
        const { data: rl } = await db.from("app_settings").select("value,updated_at").eq("key", "rules").maybeSingle();
        return json({ plans: plans ?? [], free_daily_swipes: FREE_DAILY_SWIPES, admins: ADMINS.length,
          auto_approve: auto?.value === true, auto_changed_at: auto?.updated_at ?? null,
          rules: { ...RULE_DEFAULTS, ...(rl?.value ?? {}) }, rules_changed_at: rl?.updated_at ?? null, rules_free_swipes_cap: FREE_DAILY_SWIPES });
      }

      // Daily rules for the new apps (bot, web app, Android): swipes and likes per day, free and Plus.
      // tebesa-social reads them on every swipe. Free swipes can't go above FREE_DAILY_SWIPES (rapid-processor's own limit).
      if (action === "admin_rules_set") {
        const r = body.rules ?? {};
        const num = (v: unknown, lo: number, hi: number) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };
        const next = {
          free_swipes: num(r.free_swipes, 1, FREE_DAILY_SWIPES), free_likes: num(r.free_likes, 0, 1000),
          plus_swipes: num(r.plus_swipes, 1, 5000), plus_likes: num(r.plus_likes, 0, 5000),
        };
        if (Object.values(next).some((v) => v === null)) return json({ error: "bad_rules", free_swipes_max: FREE_DAILY_SWIPES }, 400);
        if (next.free_likes! > next.free_swipes! || next.plus_likes! > next.plus_swipes!) return json({ error: "likes_over_swipes" }, 400);
        const { data: old } = await db.from("app_settings").select("value").eq("key", "rules").maybeSingle();
        const { error } = await db.from("app_settings").upsert(
          { key: "rules", value: next, updated_at: new Date().toISOString(), updated_by: tgu.id }, { onConflict: "key" });
        if (error) return json({ error: "db_settings: " + error.message }, 500);
        const was = { ...RULE_DEFAULTS, ...(old?.value ?? {}) };
        await audit(tgu.id, "Changed daily rules", "Swipes and likes per day",
          `Free ${was.free_swipes}/${was.free_likes} → ${next.free_swipes}/${next.free_likes}, Plus ${was.plus_swipes}/${was.plus_likes} → ${next.plus_swipes}/${next.plus_likes} (swipes/likes)`);
        return json({ ok: true, rules: next });
      }

      // Automatic Telebirr approval on/off. When on, the database approves each new receipt at once (trigger
      // payments_telebirr_auto; not while the person's previous automatic plan is still running). Admins can still look at them under Approved.
      if (action === "admin_auto_set") {
        const on = body.on === true;
        const { error } = await db.from("app_settings").upsert(
          { key: "telebirr_auto_approve", value: on, updated_at: new Date().toISOString(), updated_by: tgu.id }, { onConflict: "key" });
        if (error) return json({ error: "db_settings: " + error.message }, 500);
        await audit(tgu.id, on ? "Turned ON automatic Telebirr approval" : "Turned OFF automatic Telebirr approval", "Telebirr receipts");
        return json({ ok: true, auto_approve: on });
      }

      if (action === "admin_plan_save") {
        const id = String(body.id ?? "");
        const { data: old } = await db.from("plans").select("id,price_etb,price_stars,active").eq("id", id).maybeSingle();
        if (!old || id === "admin_test") return json({ error: "bad_plan" }, 400);
        const birr = Math.floor(Number(body.price_etb)), stars = Math.floor(Number(body.price_stars));
        if (!(birr >= 1 && birr <= 1_000_000) || !(stars >= 1 && stars <= 1_000_000)) return json({ error: "bad_price" }, 400);
        const active = body.active !== false;
        const { error } = await db.from("plans").update({ price_etb: birr, price_stars: stars, active }).eq("id", id);
        if (error) return json({ error: "db_plans: " + error.message }, 500);
        const changes = [
          old.price_etb !== birr ? `Birr ${old.price_etb} → ${birr}` : "", old.price_stars !== stars ? `Stars ${old.price_stars} → ${stars}` : "",
          old.active !== active ? (active ? "turned on" : "turned off") : "",
        ].filter(Boolean).join(", ");
        if (changes) await audit(tgu.id, "Changed price", `${id} plan`, changes);
        return json({ ok: true });
      }

      // Every admin action, newest first.
      if (action === "admin_audit") {
        const lim = Math.min(Math.max(Math.floor(Number(body.limit)) || 200, 1), 500);
        const { data: rows, error } = await db.from("admin_audit").select("id,admin_tid,action,target,detail,created_at")
          .order("created_at", { ascending: false }).limit(lim);
        if (error) return json({ error: "db_audit: " + error.message }, 500);
        const tids = [...new Set((rows ?? []).map((r: any) => r.admin_tid))];
        const { data: names } = tids.length ? await db.from("users").select("telegram_id,name").in("telegram_id", tids) : { data: [] as any[] };
        const nm = new Map((names ?? []).map((n: any) => [String(n.telegram_id), n.name]));
        return json({ items: (rows ?? []).map((r: any) => ({ ...r, admin: nm.get(String(r.admin_tid)) ?? "Admin " + r.admin_tid })) });
      }

      if (action === "admin_list") {
        const st = ["pending", "approved", "rejected"].includes(body.status) ? body.status : "pending";
        const { data: rows, error: lErr } = await db.from("payments")
          .select("id,user_id,plan_id,amount,currency,receipt_path,created_at,reviewed_at,note")
          .eq("method", "telebirr").eq("status", st)
          .order("created_at", { ascending: st === "pending" }).limit(50);
        if (lErr) return json({ error: "db_list: " + lErr.message }, 500);
        const items = [];
        for (const p of rows ?? []) {
          const { data: u } = await db.from("users").select("name,telegram_id").eq("id", p.user_id).maybeSingle();
          const { data: s } = p.receipt_path
            ? await db.storage.from("receipts").createSignedUrl(p.receipt_path, 600)
            : { data: null };
          items.push({
            id: p.id, plan: p.plan_id, amount: p.amount, currency: p.currency,
            at: p.created_at, reviewed_at: p.reviewed_at, note: p.note,
            name: u?.name ?? "?", telegram_id: u?.telegram_id, receipt_url: s?.signedUrl ?? "",
          });
        }
        const counts: Record<string, number> = {};
        for (const k of ["pending", "approved", "rejected"]) {
          const { count } = await db.from("payments").select("id", { count: "exact", head: true }).eq("method", "telebirr").eq("status", k);
          counts[k] = count ?? 0;
        }
        return json({ items, counts, status: st });
      }

      if (action === "admin_approve") {
        if (!isUuid(body.payment) && !/^\d{1,18}$/.test(String(body.payment ?? ""))) return json({ error: "bad_payment" }, 400);
        const { data: pay, error: upErr } = await db.from("payments")
          .update({ status: "approved", reviewed_at: new Date().toISOString() })
          .eq("id", body.payment).eq("status", "pending").eq("method", "telebirr")
          .select("id,user_id,plan_id").maybeSingle();
        if (upErr) return json({ error: "db_payments: " + upErr.message }, 500);
        if (!pay) return json({ error: "already_processed" }, 409);
        const { data: pl } = await db.from("plans").select("days").eq("id", pay.plan_id).maybeSingle();
        if (!pl) return json({ error: "bad_plan" }, 400);
        let until: string;
        try { until = await grantGold(pay.user_id, pl.days); }
        catch (e) {
          await db.from("payments").update({ status: "pending" }).eq("id", pay.id);
          return json({ error: String((e as Error).message ?? e) }, 500);
        }
        await notifyUser(pay.user_id, "gold", `🌟 Tebesa Plus is active until ${until.slice(0, 10)}. Enjoy!`);
        await audit(tgu.id, "Approved receipt", await who(pay.user_id), `${pay.plan_id} · payment ${pay.id}`);
        return json({ ok: true, until });
      }

      if (action === "admin_reject") {
        if (!isUuid(body.payment) && !/^\d{1,18}$/.test(String(body.payment ?? ""))) return json({ error: "bad_payment" }, 400);
        const reason = String(body.reason ?? "Receipt could not be verified").slice(0, 200);
        const { data: pay, error: upErr } = await db.from("payments")
          .update({ status: "rejected", note: reason, reviewed_at: new Date().toISOString() })
          .eq("id", body.payment).eq("status", "pending").select("id,user_id").maybeSingle();
        if (upErr) return json({ error: "db_payments: " + upErr.message }, 500);
        if (!pay) return json({ error: "already_processed" }, 409);
        await notifyUser(pay.user_id, "gold", `Your Telebirr receipt was not approved: ${reason}. Please upload a clear receipt again.`);
        await audit(tgu.id, "Rejected receipt", await who(pay.user_id), `${reason} · payment ${pay.id}`);
        return json({ ok: true });
      }

      if (action === "admin_grant") {
        if (!Number.isSafeInteger(body.telegram_id)) return json({ error: "bad_telegram_id" }, 400);
        const days = Math.min(Math.max(Math.floor(Number(body.days)) || 0, 1), 365);
        const { data: u } = await db.from("users").select("id").eq("telegram_id", body.telegram_id).maybeSingle();
        if (!u) return json({ error: "user_not_found" }, 404);
        const until = await grantGold(u.id, days);
        await notifyUser(u.id, "gold", `🌟 Tebesa Plus is active until ${until.slice(0, 10)}. Enjoy!`);
        await audit(tgu.id, "Gave Plus", await who(u.id), `${days} days, until ${until.slice(0, 10)}`);
        return json({ ok: true, until });
      }

      if (action === "admin_revoke") {
        if (!Number.isSafeInteger(body.telegram_id)) return json({ error: "bad_telegram_id" }, 400);
        const { data: u } = await db.from("users").select("id").eq("telegram_id", body.telegram_id).maybeSingle();
        if (!u) return json({ error: "user_not_found" }, 404);
        await db.from("subscriptions").update({ expires_at: new Date().toISOString(), expired_notified: true }).eq("user_id", u.id);
        await audit(tgu.id, "Removed Plus", await who(u.id));
        return json({ ok: true });
      }

    return json({ error: "unknown_action" }, 400);
  } catch (e) {
    console.error("unhandled", e);
    return json({ error: "server_error" }, 500);
  }
});
