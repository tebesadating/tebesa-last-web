import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const BOT_TOKEN = Deno.env.get("BOT_TOKEN") ?? "";
const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// 5xx bodies: log the detail server-side, send only a short error code to the app.
const json = (b: unknown, s = 200) => {
  if (s >= 400 && s < 500) console.warn("client error", s, (b as any)?.error ?? "");
  if (s >= 500 && b && typeof (b as any).error === "string") {
    console.error("server error:", (b as any).error);
    b = { ...(b as any), error: String((b as any).error).split(":")[0].slice(0, 40) };
  }
  return new Response(JSON.stringify(b), {
    status: s,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
};

const enc = new TextEncoder();

async function hmac(key: ArrayBuffer | Uint8Array, msg: string) {
  const k = await crypto.subtle.importKey(
    "raw",
    key,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  return new Uint8Array(
    await crypto.subtle.sign("HMAC", k, enc.encode(msg))
  );
}

const hex = (u: Uint8Array) =>
  [...u].map((b) => b.toString(16).padStart(2, "0")).join("");

// Constant-time string comparison (hash / secret checks).
function safeEq(a: string, b: string) {
  const x = enc.encode(a), y = enc.encode(b);
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return d === 0;
}
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);

// Best-effort per-instance rate limiter. Edge Function instances are short-lived
// and not shared, so this only stops bursts; use a DB-backed counter for hard limits.
const hits = new Map<string, { n: number; reset: number }>();
function rateLimited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || h.reset <= now) {
    if (hits.size > 5000) for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
    hits.set(key, { n: 1, reset: now + windowMs });
    return false;
  }
  h.n++;
  return h.n > max;
}
// Per-action limits: [max requests, window ms]
const LIMITS: Record<string, [number, number]> = {
  save: [10, 60_000], swipe: [90, 60_000], rewind: [20, 60_000],
  receipt: [5, 600_000], stars_invoice: [8, 600_000], delete_account: [3, 600_000],
  ghost_mode: [20, 60_000], top_picks: [30, 60_000],
};

// Profile text: strip control characters, trim, cap length.
const cleanText = (v: unknown, max: number) =>
  String(v ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, max);
// Photos. The app currently sends compressed JPEG/PNG/WebP data URIs, so those
// stay allowed (size-capped). https URLs are allowed only from this project's own
// Supabase Storage, or if the user ALREADY has that exact URL saved (so nothing
// that works today is dropped). Anything else (javascript:, other hosts) is refused.
const STORAGE_HOST = (() => { try { return new URL(Deno.env.get("SUPABASE_URL") ?? "").host; } catch { return ""; } })();
const DATA_IMG_RE = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
function okPhotoUrl(u: unknown, existing: Set<string>): u is string {
  if (typeof u !== "string" || !u) return false;
  if (u.startsWith("data:")) return u.length <= 900_000 && DATA_IMG_RE.test(u);
  if (u.length > 600) return false;
  if (existing.has(u) && /^https:\/\//i.test(u)) return true;
  try {
    const x = new URL(u);
    return x.protocol === "https:" && !!STORAGE_HOST && x.host === STORAGE_HOST && x.pathname.startsWith("/storage/v1/object/");
  } catch { return false; }
}
// Receipt images: the bytes must really be the declared image type.
function magicOk(b: Uint8Array, mime: string) {
  if (mime === "image/png") return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  if (mime === "image/jpeg") return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (mime === "image/webp") return b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45;
  return false;
}

// Accepts BOTH Telegram Mini App initData (24 h) and Telegram Login Widget data
// used by the Android app (30 days). Each is verified with its own HMAC key.
async function tgUser(initData: string) {
  const p = new URLSearchParams(initData);
  const hash = p.get("hash");

  if (!hash || !BOT_TOKEN) return null;

  p.delete("hash");

  const dcs = [...p.entries()]
    .map(([k, v]) => `${k}=${v}`)
    .sort()
    .join("\n");

  const isWidget = !p.has("user") && p.has("id");
  const secret = isWidget
    ? await crypto.subtle.digest("SHA-256", enc.encode(BOT_TOKEN))
    : await hmac(enc.encode("WebAppData"), BOT_TOKEN);

  if (!safeEq(hex(await hmac(secret, dcs)), hash)) return null;

  const authDate = Number(p.get("auth_date") ?? 0);
  const ageSeconds = Date.now() / 1000 - authDate;
  const maxAge = isWidget ? 30 * 86400 : 86400;
  if (!Number.isFinite(authDate) || authDate <= 0 || ageSeconds > maxAge || ageSeconds < -30) {
    return null;
  }

  try {
    const u = isWidget
      ? { id: Number(p.get("id")), first_name: p.get("first_name") ?? "", username: p.get("username") ?? undefined }
      : JSON.parse(p.get("user") ?? "null");
    return u && Number.isSafeInteger(u.id) && u.id > 0 ? u : null;
  } catch {
    return null;
  }
}

const age = (d: string | null) =>
  d ? Math.floor((Date.now() - new Date(d).getTime()) / 31557600000) : null;

// ---------- GENDER / PREFERENCE RULES ----------
// The app stores exactly three canonical values:
//   users.gender        -> "Man" | "Woman"
//   users.interested_in -> "Man" | "Woman" | "Everyone"
// Older rows (or rows saved while the app UI was translated) may hold other
// spellings such as "male", "ሴት" or "Dubartii". canonGender / canonInterest
// map all of those onto the canonical values and return null when the value
// is empty or unknown.
const MAN_WORDS = new Set([
  "man", "men", "male", "males", "m", "boy", "guy",
  "ወንድ", "ወዲ", "dhiira", "nin", "wiil",
]);
const WOMAN_WORDS = new Set([
  "woman", "women", "female", "females", "w", "f", "girl", "lady",
  "ሴት", "ሰበይቲ", "dubartii", "dumar", "gabadh",
]);
const EVERYONE_WORDS = new Set([
  "everyone", "everybody", "all", "any", "anyone", "both", "men and women",
  "ሁሉም", "ኩሉ", "hundumaa", "qof walba",
]);
const norm = (v: unknown) => String(v ?? "").trim().toLowerCase();
function canonGender(v: unknown): "Man" | "Woman" | null {
  const s = norm(v);
  if (MAN_WORDS.has(s)) return "Man";
  if (WOMAN_WORDS.has(s)) return "Woman";
  return null;
}
function canonInterest(v: unknown): "Man" | "Woman" | "Everyone" | null {
  const s = norm(v);
  if (EVERYONE_WORDS.has(s)) return "Everyone";
  return canonGender(s);
}

// Short side code used by the matching rules: "m" | "f" | "any".
const side = (v: string | null) => {
  const g = canonGender(v);
  return g === "Man" ? "m" : g === "Woman" ? "f" : "any";
};

// Who does this user want to see?
//   "Man" / "Woman"  -> exactly that gender
//   "Everyone"       -> everyone
//   missing/invalid  -> the opposite of the user's own gender (safe default);
//                       if their own gender is unknown too, no restriction.
const opposite = (g: string) => (g === "m" ? "f" : g === "f" ? "m" : "any");
const wantOf = (u: any) => {
  const i = canonInterest(u?.interested_in);
  if (i === "Everyone") return "any";
  if (i === "Man") return "m";
  if (i === "Woman") return "f";
  return opposite(side(u?.gender));
};

// Two-way rule: I must want their gender AND they must want mine.
// Profiles with an unknown gender are never shown to someone who asked for a
// specific gender.
function genderCompatible(a: any, b: any): boolean {
  const aWant = wantOf(a), bWant = wantOf(b);
  const aSide = side(a?.gender), bSide = side(b?.gender);
  if (aWant !== "any" && bSide !== aWant) return false;
  if (bWant !== "any" && aSide !== bWant) return false;
  return true;
}
const isActiveStatus = (st: unknown) =>
  !["banned", "deleted", "suspended"].includes(String(st ?? "").toLowerCase());

// ---------- PROFILE COMPLETION (single source of truth) ----------
// One calculation, used by: the profile screen, the Top Picks eligibility
// column (users.profile_completion) and the top_picks query. It only uses
// fields the app really stores. Blank values never count.
// Required sign-up fields (name, birthday, gender, interest, region, religion)
// plus one photo = exactly 75 points, so a finished sign-up with a photo is
// eligible; bio, interests and education push it higher.
const COMPLETION_THRESHOLD = 75;
const COMPLETION_RULES: { key: string; points: number; ok: (u: any, photos: number) => boolean }[] = [
  { key: "name", points: 10, ok: (u) => cleanText(u?.name, 80).length >= 2 },
  { key: "birthday", points: 10, ok: (u) => { const a = age(u?.birthday ?? null); return a != null && Number.isFinite(a) && a >= 18 && a <= 120; } },
  { key: "gender", points: 10, ok: (u) => canonGender(u?.gender) !== null },
  { key: "interested_in", points: 10, ok: (u) => canonInterest(u?.interested_in) !== null },
  { key: "city", points: 10, ok: (u) => cleanText(u?.city, 100).length > 0 },
  { key: "religion", points: 5, ok: (u) => cleanText(u?.religion, 80).length > 0 },
  { key: "photo", points: 20, ok: (_u, photos) => photos >= 1 },
  { key: "bio", points: 10, ok: (u) => cleanText(u?.bio, 1000).length >= 10 },
  { key: "interests", points: 10, ok: (u) => Array.isArray(u?.interests) && new Set(u.interests.map((x: unknown) => cleanText(x, 40)).filter(Boolean)).size >= 3 },
  { key: "education_level", points: 5, ok: (u) => cleanText(u?.education_level, 100).length > 0 },
];
function computeCompletion(u: any, photoCount: number) {
  const total = COMPLETION_RULES.reduce((n, r) => n + r.points, 0);
  let got = 0;
  const missing: string[] = [];
  for (const r of COMPLETION_RULES) {
    if (r.ok(u, photoCount)) got += r.points; else missing.push(r.key);
  }
  return { percent: Math.floor((got * 100) / total), missing, threshold: COMPLETION_THRESHOLD };
}
const meetsCompletion = (percent: number) => Number(percent) >= COMPLETION_THRESHOLD;

// Keep users.profile_completion (needs the migration) equal to the calculation above.
// Never throws: if the column is not there yet, nothing else breaks.
async function syncCompletion(userId: string, percent: number, force = false) {
  try {
    if (!force) {
      const { data, error } = await db.from("users").select("profile_completion").eq("id", userId).maybeSingle();
      if (error) return false;
      if ((data as any)?.profile_completion === percent) return true;
    }
    const { error: uErr } = await db.from("users").update({ profile_completion: percent }).eq("id", userId);
    if (uErr) { console.error("completion sync failed", uErr.message); return false; }
    return true;
  } catch (e) { console.error("completion sync failed", e); return false; }
}

// Every swipe I made. PostgREST returns at most 1000 rows per request, so page
// through them: with only the first 1000 rows, people I passed long ago came back.
// A failed lookup must fail the request (an empty list would recycle passed profiles).
async function allSwipes(meId: string): Promise<{ target: string; action: string }[]> {
  const PAGE = 1000, out: { target: string; action: string }[] = [];
  for (let from = 0; from < 100 * PAGE; from += PAGE) {
    const { data, error } = await db.from("swipes").select("target,action")
      .eq("swiper", meId).order("target").range(from, from + PAGE - 1);
    if (error) throw new Error("swipes_load_failed: " + error.message);
    out.push(...(data ?? []));
    if ((data?.length ?? 0) < PAGE) break;
  }
  return out;
}

// ---------- FREE PLAN LIMITS ----------
// Free users get FREE_DAILY_SWIPES swipes (likes + passes) per day.
// The day resets at midnight Addis Ababa time (UTC+3).
const FREE_DAILY_SWIPES = Number(Deno.env.get("FREE_DAILY_SWIPES") ?? "20");
const TZ_OFFSET_MS = 3 * 3600_000;
function dayWindow() {
  const local = Date.now() + TZ_OFFSET_MS;
  const start = Math.floor(local / 86400000) * 86400000 - TZ_OFFSET_MS;
  return {
    start: new Date(start).toISOString(),
    resetAt: new Date(start + 86400000).toISOString(),
  };
}
async function swipesToday(meId: string) {
  const { start } = dayWindow();
  const { count } = await db.from("swipes")
    .select("target", { count: "exact", head: true })
    .eq("swiper", meId).gte("created_at", start);
  return count ?? 0;
}

function km(a: any, b: any) {
  if (a.lat == null || a.lng == null || b.lat == null || b.lng == null) {
    return null;
  }

  const r = (x: number) => (x * Math.PI) / 180;

  const h =
    Math.sin(r(b.lat - a.lat) / 2) ** 2 +
    Math.cos(r(a.lat)) *
      Math.cos(r(b.lat)) *
      Math.sin(r(b.lng - a.lng) / 2) ** 2;

  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

async function blockedIds(meId: string): Promise<Set<string>> {
  const { data, error } = await db
    .from("blocks")
    .select("blocker,blocked")
    .or(`blocker.eq.${meId},blocked.eq.${meId}`);
  if (error) throw new Error("blocks_load_failed: " + error.message);

  return new Set(
    (data ?? []).map((b) =>
      b.blocker === meId ? b.blocked : b.blocker
    )
  );
}

const TG_API = () => `https://api.telegram.org/bot${BOT_TOKEN}`;

async function tg(method: string, body: unknown) {
  const r = await fetch(`${TG_API()}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  return await r.json();
}

// ---------- ADMIN / GOLD HELPERS ----------
// Secret ADMIN_TELEGRAM_IDS = "123456789,987654321" (numeric Telegram IDs)
const ADMINS = (Deno.env.get("ADMIN_TELEGRAM_IDS") ?? "")
  .split(",").map((s) => s.trim()).filter(Boolean);
const isAdmin = (tid: number | string) => ADMINS.includes(String(tid));
const CRON_SECRET = Deno.env.get("CRON_SECRET") ?? "";

// Adds `days` on top of the current expiry (or from now if expired/none).
// Gold ends by itself: goldInfo() only counts expires_at > now.
async function grantGold(userId: string, days: number) {
  const { data } = await db.from("subscriptions")
    .select("expires_at").eq("user_id", userId).maybeSingle();
  const cur = data?.expires_at ? new Date(data.expires_at).getTime() : 0;
  const expires = new Date(Math.max(cur, Date.now()) + days * 86400000).toISOString();
  const { error } = await db.from("subscriptions").upsert(
    { user_id: userId, expires_at: expires, reminded: false, expired_notified: false },
    { onConflict: "user_id" },
  );
  if (error) throw new Error("grant_failed: " + error.message);
  return expires;
}

async function notifyUser(userId: string, type: string, text: string) {
  await db.from("notifications").insert({
    user_id: userId, type, body: text, read: false,
  });
  const { data: u } = await db.from("users")
    .select("telegram_id").eq("id", userId).maybeSingle();
  if (u?.telegram_id && BOT_TOKEN) {
    tg("sendMessage", { chat_id: u.telegram_id, text }).catch(() => {});
  }
}

async function goldInfo(uid: string) {
  const { data } = await db
    .from("subscriptions")
    .select("expires_at")
    .eq("user_id", uid)
    .maybeSingle();

  const until =
    data?.expires_at &&
    new Date(data.expires_at).getTime() > Date.now()
      ? data.expires_at
      : null;

  return { gold: !!until, until };
}

// ---------- GHOST MODE (Gold) ----------
// Needs one column (see README):
//   alter table users add column if not exists ghost_mode boolean not null default false;
// If the column is missing, Ghost Mode just stays off and nothing else breaks.
// Ghost Mode only counts while the user's Gold is active.
async function activeGhostIds(): Promise<Set<string>> {
  const { data: gh, error } = await db.from("users").select("id").eq("ghost_mode", true).limit(10000);
  if (error || !gh?.length) return new Set();
  const { data: subs } = await db.from("subscriptions").select("user_id")
    .gt("expires_at", new Date().toISOString()).limit(10000);
  const goldIds = new Set((subs ?? []).map((x) => x.user_id));
  return new Set(gh.map((r) => r.id).filter((id) => goldIds.has(id)));
}
/** null = the ghost_mode column does not exist yet. */
async function storedGhost(uid: string): Promise<boolean | null> {
  const { data, error } = await db.from("users").select("ghost_mode").eq("id", uid).maybeSingle();
  if (error) return null;
  return !!(data as any)?.ghost_mode;
}

async function usersById(ids: string[]) {
  if (!ids.length) return [];

  const { data } = await db
    .from("users")
    .select(COLS)
    .in("id", ids)
    .or("status.is.null,status.not.in.(banned,deleted,suspended)");

  return data ?? [];
}

// Keep the order of IDs and attach a timestamp.
async function shapeOrdered(
  me: any,
  ids: string[],
  at: Record<string, string>
) {
  const rows = await usersById(ids);
  const byId = new Map(rows.map((r) => [r.id, r]));
  const ordered = ids.map((i) => byId.get(i)).filter(Boolean);
  const shaped = await shape(me, ordered as any[]);

  return shaped.map((p: any) => ({
    ...p,
    at: at[p.id] ?? null,
  }));
}

const COLS =
  "id,name,birthday,gender,interested_in,city,religion,lat,lng,bio,education_level,interests,status";

async function shape(me: any, rows: any[]) {
  if (!rows.length) return [];

  const { data: ph } = await db
    .from("photos")
    .select("user_id,url,position")
    .in("user_id", rows.map((r) => r.id))
    .order("position");

  const photos: Record<string, string[]> = {};

  (ph ?? []).forEach((p) =>
    (photos[p.user_id] ??= []).push(p.url)
  );

  const mine = new Set((me.interests ?? []) as string[]);

  return rows.map((u) => {
    const d = km(me, u);

    const shared = ((u.interests ?? []) as string[]).filter((i) =>
      mine.has(i)
    ).length;

    const a = age(u.birthday);

    return {
      id: u.id,
      name: u.name + (a ? ", " + a : ""),
      match: Math.min(99, 60 + shared * 10),
      distance:
        d != null
          ? Math.max(1, Math.round(d)) + " km away"
          : (u.city ?? ""),
      job: u.city ?? u.education_level ?? "",
      bio: u.bio ?? "",
      interests: u.interests ?? [],
      image: (photos[u.id] ?? [])[0] ?? "",
      photos: photos[u.id] ?? [],
    };
  });
}

// ---------- SHARED DISCOVERY ELIGIBILITY ----------
// Discover and Top Picks use THIS function, so a person who may not appear in
// Discover (blocked, already swiped, banned, wrong gender, ghost, filtered out)
// can never appear in Top Picks either.
function parseFilters(raw: any) {
  const f = raw ?? {};
  const ageMin = Math.max(18, Number(f.ageMin) || 18);
  const ageMax = Math.max(ageMin, Number(f.ageMax) || 99);
  const city = typeof f.city === "string" ? f.city.trim() : "";
  const religions: string[] = Array.isArray(f.religions)
    ? f.religions.filter((x: unknown) => typeof x === "string" && x).slice(0, 20)
    : [];
  return { ageMin, ageMax, city, religions };
}

async function candidatePool(
  me: any,
  f: ReturnType<typeof parseFilters>,
  opts: { minCompletion?: number } = {},
) {
  const seen = await allSwipes(me.id);
  const skip = new Set([
    me.id,
    // "rewound" rows are undone swipes: show those people again.
    ...seen.filter((s) => s.action !== "rewound").map((s) => s.target),
    ...(await blockedIds(me.id)),
  ]);

  // Ghost Mode: Gold users in Ghost Mode only appear to people they have liked.
  const ghosts = await activeGhostIds();
  let likedMe = new Set<string>();
  if (ghosts.size) {
    const { data: lm } = await db.from("swipes").select("swiper")
      .eq("target", me.id).eq("action", "like");
    likedMe = new Set((lm ?? []).map((r) => r.swiper));
  }

  const want = wantOf(me);
  const top = opts.minCompletion != null;

  // Filter by gender in the database so the row window is not
  // wasted on people this user should never see.
  let q = db
    .from("users")
    .select(top ? COLS + ",profile_completion" : COLS)
    .or("status.is.null,status.not.in.(banned,deleted,suspended)")
    .neq("id", me.id);
  if (top) {
    q = q.gte("profile_completion", opts.minCompletion!)
      .order("profile_completion", { ascending: false }).order("id");
  }
  if (want === "m") q = q.ilike("gender", "m*");
  if (want === "f") q = q.or("gender.ilike.w*,gender.ilike.f*");
  const { data: all, error: dErr } = await q.limit(top ? 500 : 1000);
  if (dErr) throw new Error((top ? "top_picks_failed: " : "discover_failed: ") + dErr.message);

  const pool = ((all ?? []) as any[]).filter((u) => {
    if (skip.has(u.id) || !u.name) return false;
    if (ghosts.has(u.id) && !likedMe.has(u.id)) return false;
    // Two-way gender rule (my preference AND theirs), also enforced here
    // in case the database pre-filter let a legacy value through.
    if (!genderCompatible(me, u)) return false;
    if (!isActiveStatus(u.status)) return false;
    if (side(u.gender) === "any") return false; // unknown gender: never shown
    // Age filter.
    const a = age(u.birthday);
    if (a == null || !Number.isFinite(a) || a < f.ageMin || a > f.ageMax) return false;
    // City / region filter.
    if (f.city && (u.city ?? "") !== f.city) return false;
    // Religion filter (any of the selected religions).
    if (f.religions.length && !f.religions.includes(u.religion ?? "")) return false;
    // Top Picks only: the stored value is re-checked, never trusted blindly.
    if (top && !meetsCompletion(u.profile_completion)) return false;
    return true;
  });
  return pool;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS });
  }

  try {
    // Cap request size (a 4 MB receipt is ~5.4 MB of base64) before parsing.
    const raw = await req.text();
    if (raw.length > 6_000_000) return json({ error: "payload_too_large" }, 413);
    let body: any;
    try { body = JSON.parse(raw); } catch { return json({ error: "bad_json" }, 400); }
    if (!body || typeof body !== "object") return json({ error: "bad_request" }, 400);
    const { action, initData, target, dir } = body;
    if (typeof action !== "string" || action.length > 40) return json({ error: "bad_request" }, 400);

    // Scheduled job (pg_cron): remind users 3 days before Gold ends and
    // tell them when it has ended. Protected by the x-cron-secret header.
    if (action === "cron_expiry") {
      if (!CRON_SECRET || !safeEq(req.headers.get("x-cron-secret") ?? "", CRON_SECRET)) {
        return json({ error: "unauthorized" }, 401);
      }
      const now = new Date();
      const soon = new Date(now.getTime() + 3 * 86400000).toISOString();

      const { data: ending } = await db.from("subscriptions")
        .select("user_id,expires_at").eq("reminded", false)
        .gt("expires_at", now.toISOString()).lte("expires_at", soon);
      for (const s of ending ?? []) {
        await notifyUser(s.user_id, "gold",
          `⏳ Your Tebesa Gold ends on ${String(s.expires_at).slice(0, 10)}. Renew to keep seeing who likes you.`);
        await db.from("subscriptions").update({ reminded: true }).eq("user_id", s.user_id);
      }

      const { data: ended } = await db.from("subscriptions")
        .select("user_id").eq("expired_notified", false)
        .lte("expires_at", now.toISOString());
      for (const s of ended ?? []) {
        await notifyUser(s.user_id, "gold",
          "Your Tebesa Gold has ended. Renew any time to unlock Gold again.");
        await db.from("subscriptions").update({ expired_notified: true }).eq("user_id", s.user_id);
      }
      return json({ ok: true, reminded: ending?.length ?? 0, expired: ended?.length ?? 0 });
    }

    // One-off / maintenance job: recalculate users.profile_completion for existing
    // accounts with the SAME rules as above. Protected by x-cron-secret. Call it
    // repeatedly with {"offset": next} until "next" is null.
    if (action === "cron_backfill_completion") {
      if (!CRON_SECRET || !safeEq(req.headers.get("x-cron-secret") ?? "", CRON_SECRET)) {
        return json({ error: "unauthorized" }, 401);
      }
      const from = Math.max(0, Math.floor(Number(body.offset)) || 0), size = 200;
      const { data: rows, error: bErr } = await db.from("users").select(COLS).order("id").range(from, from + size - 1);
      if (bErr) return json({ error: "backfill_failed: " + bErr.message }, 500);
      const ids = (rows ?? []).map((r: any) => r.id);
      const counts = new Map<string, number>();
      if (ids.length) {
        const { data: ph } = await db.from("photos").select("user_id,url").in("user_id", ids);
        for (const x of ph ?? []) if (x.url) counts.set(x.user_id, (counts.get(x.user_id) ?? 0) + 1);
      }
      let updated = 0;
      for (const r of rows ?? []) {
        if (await syncCompletion(r.id, computeCompletion(r, counts.get(r.id) ?? 0).percent, true)) updated++;
      }
      return json({ ok: true, processed: rows?.length ?? 0, updated, next: (rows?.length ?? 0) === size ? from + size : null });
    }

    // Android app login: the hosted tebesa-login.html page pushes Telegram Login
    // Widget data here; the app polls for it with the same one-time token.
    if (action === "app_login_push" || action === "app_login_poll") {
      const ip0 = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "?";
      if (rateLimited("al:" + ip0, 40, 60_000)) return json({ error: "rate_limited" }, 429);
      const token = typeof body.token === "string" ? body.token : "";
      if (!/^[a-f0-9]{32,64}$/.test(token)) return json({ error: "bad_token" }, 400);
      if (action === "app_login_push") {
        const data = typeof body.data === "string" ? body.data : "";
        const u = await tgUser(data);
        // Opened from the app's link: Telegram signs the token into start_param, so it must match.
        const sp = new URLSearchParams(data).get("start_param");
        if (sp !== null && sp !== token) return json({ error: "unauthorized" }, 401);
        const ad = Number(new URLSearchParams(data).get("auth_date") ?? 0);
        if (!u || Date.now() / 1000 - ad > 300) return json({ error: "unauthorized" }, 401);
        const { error: pErr } = await db.from("app_login_tokens")
          .upsert({ token, data, created_at: new Date().toISOString() });
        if (pErr) return json({ error: "login_store_failed" }, 500);
        return json({ ok: true });
      }
      const { data: row } = await db.from("app_login_tokens")
        .select("data,created_at").eq("token", token).maybeSingle();
      if (!row) return json({ ok: false });
      await db.from("app_login_tokens").delete().eq("token", token); // one-time use
      if (Date.now() - new Date(row.created_at).getTime() > 600_000) return json({ ok: false });
      return json({ ok: true, initData: row.data });
    }

    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "?";
    const tgu = await tgUser(typeof initData === "string" ? initData : "");

    if (!tgu) {
      if (rateLimited("bad:" + ip, 30, 60_000)) return json({ error: "rate_limited" }, 429);
      return json({ error: "unauthorized" }, 401);
    }
    if (rateLimited("u:" + tgu.id, 240, 60_000)) return json({ error: "rate_limited" }, 429);
    const lim = LIMITS[action];
    if (lim && rateLimited(`a:${action}:${tgu.id}`, lim[0], lim[1])) return json({ error: "rate_limited" }, 429);

    let { data: me, error: meErr } = await db
      .from("users")
      .select(COLS)
      .eq("telegram_id", tgu.id)
      .maybeSingle();

    if (meErr) return json({ error: "profile_lookup_failed: " + meErr.message }, 500);

    // Suspended / banned / deleted accounts may not do anything. (They are also
    // not allowed to delete the account: that would let a banned user re-register.)
    if (me && !isActiveStatus((me as any).status)) return json({ error: "account_restricted" }, 403);

    // Self-heal old rows: rewrite non-canonical gender / preference values
    // (e.g. saved while the UI was translated) to "Man" / "Woman" / "Everyone".
    if (me) {
      const fixG = canonGender(me.gender);
      const fixI = canonInterest(me.interested_in);
      const patch: Record<string, string> = {};
      if (fixG && fixG !== me.gender) patch.gender = fixG;
      if (fixI && fixI !== me.interested_in) patch.interested_in = fixI;
      if (Object.keys(patch).length) {
        const { error: healErr } = await db.from("users").update(patch).eq("id", me.id);
        if (!healErr) me = { ...me, ...patch };
        else console.error("gender self-heal failed", healErr.message);
      }
    }

    // Profile bootstrap/read/write must work even before a users row exists.
    if (action === "get") {
      if (!me) return json({ exists: false });
      const { data: ph, error: phErr } = await db.from("photos")
        .select("url,position").eq("user_id", me.id).order("position");
      if (phErr) return json({ error: "photos_load_failed: " + phErr.message }, 500);
      const interests = Array.isArray(me.interests) ? me.interests : [];
      const completion = computeCompletion(me, (ph ?? []).filter((x) => x.url).length);
      await syncCompletion(me.id, completion.percent); // heals old rows; never throws
      return json({ exists: true, completion, profile: {
        language: "", gender: me.gender ?? "", interest: me.interested_in ?? "",
        goal: "", religion: me.religion ?? "", photos: (ph ?? []).map((x) => x.url),
        selectedInterests: interests,
        user: { name: me.name ?? "", dob: me.birthday ?? "", country: "Ethiopia",
          city: me.city ?? "", bio: me.bio ?? "", educationLevel: me.education_level ?? "" }
      }});
    }

    if (action === "save") {
      const profile = body.profile ?? {};
      const u = profile.user ?? {};
      const birthday = typeof u.dob === "string" ? u.dob : "";
      const name = cleanText(u.name, 80);
      if (name.length < 2) return json({ error: "name_required" }, 400);
      if (!birthday || Number.isNaN(new Date(birthday).getTime())) return json({ error: "invalid_birthday" }, 400);
      const years = age(birthday);
      if (years == null || years < 18) return json({ error: "must_be_18" }, 400);
      // Accept any known spelling/translation but always store the canonical value.
      const gender = canonGender(profile.gender);
      const interested = canonInterest(profile.interest);
      if (!gender) return json({ error: "invalid_gender" }, 400);
      if (!interested) return json({ error: "invalid_interest" }, 400);
      const row: Record<string, unknown> = {
        telegram_id: tgu.id, name, birthday, gender,
        interested_in: interested,
        city: cleanText(u.city, 100),
        religion: cleanText(profile.religion, 80),
        bio: cleanText(u.bio, 1000),
        education_level: cleanText(u.educationLevel, 100),
        interests: Array.isArray(profile.selectedInterests)
          ? [...new Set(
              profile.selectedInterests
                .filter((x: unknown) => typeof x === "string")
                .map((x: string) => cleanText(x, 40))
                .filter((x: string) => x.length > 0),
            )].slice(0, 10)
          : [],
      };
      let savedUser: any;
      if (me) {
        const { data, error } = await db.from("users").update(row).eq("id", me.id).select(COLS).single();
        if (error) return json({ error: "profile_save_failed: " + error.message }, 500);
        savedUser = data;
      } else {
        const { data, error } = await db.from("users").insert(row).select(COLS).single();
        if (error) return json({ error: "profile_create_failed: " + error.message }, 500);
        savedUser = data;
      }
      const { data: oldPh } = await db.from("photos").select("url").eq("user_id", savedUser.id);
      const existingUrls = new Set<string>((oldPh ?? []).map((r: any) => String(r.url)));
      const photoUrls = Array.isArray(profile.photos)
        ? profile.photos.filter((x: unknown) => okPhotoUrl(x, existingUrls)).slice(0, 6)
        : [];
      const { error: clearPhotosErr } = await db.from("photos").delete().eq("user_id", savedUser.id);
      if (clearPhotosErr) return json({ error: "photos_clear_failed: " + clearPhotosErr.message }, 500);
      if (photoUrls.length) {
        const { error: photoErr } = await db.from("photos").insert(photoUrls.map((url: string, position: number) => ({
          user_id: savedUser.id,
          // The existing photos table requires storage_key to be non-null.
          // Keep a stable per-user/per-slot key for the current URL-based photo flow.
          storage_key: `profile/${savedUser.id}/${position}`,
          url,
          position
        })));
        if (photoErr) return json({ error: "photos_save_failed: " + photoErr.message }, 500);
      }
      // Recalculate completion from what is now really stored, so Top Picks
      // eligibility follows every create / edit automatically.
      const completion = computeCompletion(savedUser, photoUrls.length);
      await syncCompletion(savedUser.id, completion.percent, true);
      return json({ ok: true, photos: photoUrls, completion });
    }

    if (!me) {
      // The app polls these before sign-up is finished. Answer 200 with an empty
      // result instead of 404, so the logs stay clean and the app does not retry.
      const EMPTY: Record<string, unknown> = {
        status: { gold: false, until: null, unread: 0, likes: 0, plans: [], pending_receipt: false,
          is_admin: isAdmin(tgu.id), free_daily_swipes: FREE_DAILY_SWIPES, swipes_left: FREE_DAILY_SWIPES,
          reset_at: dayWindow().resetAt, ghost_mode: false, ghost_ready: false },
        notifications: { items: [], unread: 0 },
        notifications_read: { ok: true },
        matches: { matches: [] },
        likes: { locked: true, count: 0, profiles: [] },
        liked: { profiles: [] },
        discover: { profiles: [] },
        top_picks: { profiles: [] },
      };
      if (action in EMPTY) return json({ ...(EMPTY[action] as object), no_profile: true });
      return json({ error: "no_profile" }, 403);
    }

    // Discover profiles (gender preference + filters + free daily limit).
    if (action === "discover") {
      const { gold } = await goldInfo(me.id);
      const { resetAt } = dayWindow();
      let swipesLeft: number | null = null;
      if (!gold) {
        swipesLeft = Math.max(0, FREE_DAILY_SWIPES - (await swipesToday(me.id)));
        if (swipesLeft === 0) {
          return json({ profiles: [], gold, limitReached: true, swipesLeft: 0, resetAt });
        }
      }

      // Filters sent by the app (Filters screen). Anything missing = no limit.
      const f = parseFilters(body.filters);
      let pool: any[];
      try { pool = await candidatePool(me, f); }
      catch (e) { return json({ error: String((e as Error).message ?? e) }, 500); }

      // People in my city first, then by distance when locations exist.
      pool.sort((x, y) =>
        Number((y.city ?? "") === (me.city ?? "")) - Number((x.city ?? "") === (me.city ?? "")) ||
        (km(me, x) ?? 9e3) - (km(me, y) ?? 9e3)
      );

      const take = swipesLeft == null ? 30 : Math.min(30, swipesLeft);
      const shaped = (await shape(me, pool.slice(0, take * 3))).filter((p: any) => p.image).slice(0, take);
      return json({
        profiles: shaped,
        gold,
        limitReached: false,
        swipesLeft,
        resetAt,
      });
    }

    // Top Picks for the home page.
    //  - The viewer must be >= COMPLETION_THRESHOLD % complete (computed live, so an edit counts at once).
    //  - Candidates must be >= COMPLETION_THRESHOLD % complete and pass every Discover rule
    //    (preferences both ways, filters, not blocked / swiped / deleted / banned / ghost).
    //  - Exactly TOP_PICKS_COUNT people, re-drawn every TOP_PICKS_DAYS days (same 3 on every refresh in a window).
    if (action === "top_picks") {
      const { data: myPh } = await db.from("photos").select("url").eq("user_id", me.id);
      const mineC = computeCompletion(me, (myPh ?? []).filter((x: any) => x.url).length);
      await syncCompletion(me.id, mineC.percent);
      const TOP_PICKS_COUNT = 3, TOP_PICKS_DAYS = 3, DAY = 86400000;
      const windowNo = Math.floor(Date.now() / (TOP_PICKS_DAYS * DAY));
      const rotatesAt = new Date((windowNo + 1) * TOP_PICKS_DAYS * DAY).toISOString();
      if (!meetsCompletion(mineC.percent)) {
        return json({ profiles: [], eligible: false, completion: mineC, threshold: COMPLETION_THRESHOLD, rotatesAt });
      }
      const f = parseFilters(body.filters);
      let pool: any[];
      try { pool = await candidatePool(me, f, { minCompletion: COMPLETION_THRESHOLD }); }
      catch (e) {
        const msg = String((e as Error).message ?? e);
        // Migration not deployed yet: say so instead of showing nothing.
        if (/profile_completion/.test(msg)) return json({ error: "top_picks_not_ready" }, 500);
        return json({ error: msg }, 500);
      }
      const mine = new Set((me.interests ?? []) as string[]);
      const score = (u: any) =>
        ((u.interests ?? []) as string[]).filter((i) => mine.has(i)).length * 10 +
        ((u.city ?? "") !== "" && u.city === me.city ? 15 : 0) +
        Number(u.profile_completion) / 10 -
        Math.min(30, km(me, u) ?? 30) / 10;
      pool.sort((x, y) => score(y) - score(x) || String(x.id).localeCompare(String(y.id)));
      // Only people with a real photo can be a pick. Look at the best candidates first.
      const shaped = (await shape(me, pool.slice(0, 60))).filter((p: any) => p.image);
      // Stable "random" order for this user + this 3-day window (FNV-1a hash), best-scored half only.
      const hash = (str: string) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
      const top = shaped.slice(0, Math.max(TOP_PICKS_COUNT * 3, 9));
      top.sort((a: any, b: any) => hash(`${me.id}:${windowNo}:${a.id}`) - hash(`${me.id}:${windowNo}:${b.id}`));
      const seenIds = new Set<string>();
      const picks = top.filter((p: any) => !seenIds.has(p.id) && seenIds.add(p.id)).slice(0, TOP_PICKS_COUNT);
      return json({ profiles: picks, eligible: true, completion: mineC, threshold: COMPLETION_THRESHOLD, rotatesAt });
    }

    // Like or pass on a profile.
    if (action === "swipe") {
      if (!isUuid(target) || target === me.id) {
        return json({ error: "bad_target" }, 400);
      }

      if ((await blockedIds(me.id)).has(target)) {
        return json({ error: "blocked" }, 403);
      }

      const act = dir === "like" ? "like" : "pass";

      // Backend enforcement: a like is only allowed on an active profile whose
      // gender matches my preference (and who wants my gender). Passing is
      // always allowed because the app also uses it to hide/unmatch people.
      if (act === "like") {
        const { data: tRow, error: tErr } = await db.from("users")
          .select(COLS).eq("id", target).maybeSingle();
        if (tErr) return json({ error: "swipe_failed: " + tErr.message }, 500);
        if (!tRow || !isActiveStatus(tRow.status)) return json({ error: "not_eligible" }, 403);
        if (!genderCompatible(me, tRow)) {
          // Already-matched pairs may still re-like (idempotent); everyone else is refused.
          const { data: ex } = await db.from("matches").select("user_a")
            .or(`and(user_a.eq.${me.id},user_b.eq.${target}),and(user_a.eq.${target},user_b.eq.${me.id})`)
            .limit(1);
          if (!ex?.length) return json({ error: "not_eligible" }, 403);
        }
      }

      // Free plan: daily swipe limit (re-swiping the same person is free).
      // Keep the original timestamp when updating an existing swipe row so
      // changing its action cannot artificially increment today's counter.
      const { data: previousSwipe, error: previousSwipeErr } = await db.from("swipes")
        .select("target,created_at")
        .eq("swiper", me.id).eq("target", target).maybeSingle();
      if (previousSwipeErr) {
        return json({ error: "swipe_lookup_failed: " + previousSwipeErr.message }, 500);
      }

      const { gold: isGoldSwiper } = await goldInfo(me.id);
      if (!isGoldSwiper && !previousSwipe && (await swipesToday(me.id)) >= FREE_DAILY_SWIPES) {
        return json({ error: "swipe_limit", resetAt: dayWindow().resetAt }, 429);
      }

      const { error: swErr } = await db.from("swipes").upsert(
        {
          swiper: me.id,
          target,
          action: act,
          created_at: previousSwipe?.created_at ?? new Date().toISOString(),
        },
        { onConflict: "swiper,target" }
      );

      if (swErr) {
        return json({ error: "swipe_failed: " + swErr.message }, 500);
      }

      let matched = false;

      if (act === "like") {
        const { data: back } = await db
          .from("swipes")
          .select("action")
          .eq("swiper", target)
          .eq("target", me.id)
          .maybeSingle();

        matched = back?.action === "like";

        // Save the match so the "matches" action can list it.
        if (matched) {
          const [user_a, user_b] = [me.id, target].sort();
          const { data: existing } = await db.from("matches").select("user_a")
            .or(`and(user_a.eq.${me.id},user_b.eq.${target}),and(user_a.eq.${target},user_b.eq.${me.id})`)
            .limit(1);
          if (!existing?.length) {
            const { error: mErr } = await db.from("matches").insert({ user_a, user_b });
            if (mErr) console.error("match insert failed", mErr.message);
          }
        }

        if (matched && BOT_TOKEN) {
          // Best-effort Telegram notification.
          // It may fail if the other person never started the bot.
          const { data: other } = await db
            .from("users")
            .select("telegram_id")
            .eq("id", target)
            .maybeSingle();

          if (other?.telegram_id) {
            tg("sendMessage", {
              chat_id: other.telegram_id,
              text: `💘 It's a match with ${me.name}! Open Tebesa to say hello.`,
            }).catch(() => {});
          }
        }
      }

      return json({ ok: true, matched });
    }

    // Gold: undo my most recent swipe and give the profile back to the app.
    // Like Tinder, only the very last swipe can be undone: the app sends the
    // profile it wants back, and it must be my newest swipe.
    if (action === "rewind") {
      const { gold } = await goldInfo(me.id);
      if (!gold) return json({ error: "gold_required" }, 403);
      if (!isUuid(target)) return json({ error: "nothing_to_rewind" }, 400);

      const { data: last, error: lErr } = await db.from("swipes")
        .select("target,action,created_at").eq("swiper", me.id)
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (lErr) return json({ error: "rewind_failed: " + lErr.message }, 500);
      if (!last) return json({ error: "nothing_to_rewind" }, 404);
      // "rewound" = my newest swipe was already undone, so nothing older can be.
      if (last.target !== target || last.action === "rewound") {
        return json({ error: "not_last_swipe" }, 409);
      }

      const undone = last.action as string;
      // A like that already became a match can't be undone (use Unmatch instead).
      if (last.action === "like") {
        const { data: back } = await db.from("swipes").select("action")
          .eq("swiper", last.target).eq("target", me.id).maybeSingle();
        const { data: m } = await db.from("matches").select("user_a")
          .or(`and(user_a.eq.${me.id},user_b.eq.${last.target}),and(user_a.eq.${last.target},user_b.eq.${me.id})`)
          .limit(1);
        if (back?.action === "like" || m?.length) return json({ error: "already_matched" }, 409);
      }

      // Keep the row but mark it "rewound" (same time), so it stays my newest
      // swipe and blocks rewinding further back until I swipe again.
      // If the database doesn't allow that value, just delete the swipe instead.
      const { error: rErr } = await db.from("swipes").update({ action: "rewound" })
        .eq("swiper", me.id).eq("target", last.target);
      if (rErr) {
        const { error: dErr } = await db.from("swipes").delete()
          .eq("swiper", me.id).eq("target", last.target);
        if (dErr) return json({ error: "rewind_failed: " + dErr.message }, 500);
      }

      const [profile] = await shapeOrdered(me, [last.target], {});
      return json({ ok: true, undone, profile: profile ?? null });
    }

    // Gold: turn Ghost Mode on/off.
    if (action === "ghost_mode") {
      const on = body.on === true;
      if (on && !(await goldInfo(me.id)).gold) return json({ error: "gold_required" }, 403);
      const { error: gErr } = await db.from("users").update({ ghost_mode: on }).eq("id", me.id);
      if (gErr) {
        console.error("ghost_mode update failed", gErr.message);
        return json({ error: "ghost_not_ready" }, 500);
      }
      return json({ ok: true, ghost_mode: on });
    }

    // Retrieve matches.
    if (action === "matches") {
      const { data: ms } = await db
        .from("matches")
        .select("user_a,user_b,created_at")
        .or(`user_a.eq.${me.id},user_b.eq.${me.id}`)
        .order("created_at", { ascending: false });

      const blocked = await blockedIds(me.id);
      const at: Record<string, string> = {};
      const ids: string[] = [];

      for (const m of ms ?? []) {
        const other = m.user_a === me.id ? m.user_b : m.user_a;

        if (blocked.has(other)) continue;

        ids.push(other);
        at[other] = m.created_at;
      }

      return json({ matches: await shapeOrdered(me, ids, at) });
    }

    // People who liked me and I haven't answered yet.
    // Identities are available only to Gold members.
    if (action === "likes") {
      const { data: rows } = await db
        .from("swipes")
        .select("swiper,created_at")
        .eq("target", me.id)
        .eq("action", "like")
        .order("created_at", { ascending: false })
        .limit(200);

      const mine = await allSwipes(me.id);

      const answered = new Set(mine.filter((s) => s.action !== "rewound").map((s) => s.target));
      const blocked = await blockedIds(me.id);
      const ghosts = await activeGhostIds(); // Ghost Mode users stay out of "Who Liked You"

      const pending = (rows ?? []).filter(
        (r) => !answered.has(r.swiper) && !blocked.has(r.swiper) && !ghosts.has(r.swiper)
      );

      const valid = (await usersById(pending.map((r) => r.swiper)))
        .filter((u: any) => genderCompatible(me, u));
      const validIds = new Set(valid.map((v) => v.id));

      const list = pending.filter((r) => validIds.has(r.swiper));
      const { gold } = await goldInfo(me.id);

      if (!gold) {
        return json({ locked: true, count: list.length, profiles: [] });
      }

      const at: Record<string, string> = {};

      list.forEach((r) => (at[r.swiper] = r.created_at));

      return json({
        locked: false,
        count: list.length,
        profiles: await shapeOrdered(
          me,
          list.map((r) => r.swiper),
          at
        ),
      });
    }

    // People I liked who haven't liked me back yet.
    if (action === "liked") {
      const { data: rows } = await db
        .from("swipes")
        .select("target,created_at")
        .eq("swiper", me.id)
        .eq("action", "like")
        .order("created_at", { ascending: false })
        .limit(200);

      const { data: ms } = await db
        .from("matches")
        .select("user_a,user_b")
        .or(`user_a.eq.${me.id},user_b.eq.${me.id}`);

      const matchedIds = new Set(
        (ms ?? []).map((m) =>
          m.user_a === me.id ? m.user_b : m.user_a
        )
      );

      const blocked = await blockedIds(me.id);

      const list = (rows ?? []).filter(
        (r) => !matchedIds.has(r.target) && !blocked.has(r.target)
      );

      const at: Record<string, string> = {};

      list.forEach((r) => (at[r.target] = r.created_at));

      return json({
        profiles: await shapeOrdered(
          me,
          list.map((r) => r.target),
          at
        ),
      });
    }

    // Notifications.
    if (action === "notifications") {
      const { data: rows } = await db
        .from("notifications")
        .select("id,actor_id,type,body,read,created_at")
        .eq("user_id", me.id)
        .order("created_at", { ascending: false })
        .limit(50);

      const { gold } = await goldInfo(me.id);
      const blocked = await blockedIds(me.id);

      const list = (rows ?? []).filter(
        (n) => !n.actor_id || !blocked.has(n.actor_id)
      );

      const actors = await shape(
        me,
        await usersById(
          [...new Set(list.map((n) => n.actor_id).filter(Boolean))] as string[]
        )
      );

      const byId = new Map(actors.map((a: any) => [a.id, a]));

      const items = list.map((n) => {
        const a: any = n.actor_id ? byId.get(n.actor_id) : null;

        // Free members must not learn who liked them
        // from the notification list.
        const hide = n.type === "like" && !gold;

        return {
          id: n.id,
          type: n.type,
          text: n.body,
          read: n.read,
          at: n.created_at,
          actor_id: hide ? null : n.actor_id,
          name: a && !hide ? String(a.name).split(",")[0] : null,
          image: a && !hide ? a.image : "",
        };
      });

      return json({
        items,
        unread: items.filter((i) => !i.read).length,
      });
    }

    // Mark notifications as read.
    if (action === "notifications_read") {
      await db
        .from("notifications")
        .update({ read: true })
        .eq("user_id", me.id)
        .eq("read", false);

      return json({ ok: true });
    }

    // Gold status, counters, and plan prices.
    if (action === "status") {
      const g = await goldInfo(me.id);

      const { count: unread } = await db
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", me.id)
        .eq("read", false);

      const { data: plans } = await db
        .from("plans")
        .select("id,days,price_etb,price_stars")
        .eq("active", true);

      const { data: pend } = await db
        .from("payments")
        .select("id")
        .eq("user_id", me.id)
        .eq("method", "telebirr")
        .eq("status", "pending")
        .limit(1);

      const { data: lk } = await db
        .from("swipes")
        .select("swiper")
        .eq("target", me.id)
        .eq("action", "like");

      const mine = await allSwipes(me.id);

      const answered = new Set(mine.filter((s) => s.action !== "rewound").map((s) => s.target));
      const ghosts = await activeGhostIds();

      const likes = (lk ?? []).filter(
        (r) => !answered.has(r.swiper) && !ghosts.has(r.swiper)
      ).length;
      const ghostStored = await storedGhost(me.id);

      return json({
        gold: g.gold,
        until: g.until,
        unread: unread ?? 0,
        likes,
        plans: plans ?? [],
        pending_receipt: !!pend?.length,
        is_admin: isAdmin(tgu.id),
        free_daily_swipes: FREE_DAILY_SWIPES,
        swipes_left: g.gold ? null : Math.max(0, FREE_DAILY_SWIPES - (await swipesToday(me.id))),
        reset_at: dayWindow().resetAt,
        ghost_mode: g.gold && ghostStored === true,
        ghost_ready: ghostStored !== null,
      });
    }

    // Telebirr: upload receipt; admin approves later.
    if (action === "receipt") {
      const { plan, image } = body;

      const { data: pl } = await db
        .from("plans")
        .select("*")
        .eq("id", plan)
        .eq("active", true)
        .maybeSingle();

      if (!pl) return json({ error: "bad_plan" }, 400);

      if (typeof plan !== "string") return json({ error: "bad_plan" }, 400);
      const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
        String(image ?? "")
      );

      if (!m) return json({ error: "bad_image" }, 400);
      if (m[2].length > 5_500_000) return json({ error: "image_too_large" }, 413);

      let bytes: Uint8Array;
      try {
        bytes = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
      } catch {
        return json({ error: "bad_image" }, 400);
      }

      if (bytes.length > 4_000_000) {
        return json({ error: "image_too_large" }, 413);
      }
      if (!magicOk(bytes, m[1])) return json({ error: "bad_image" }, 400);

      const { data: pend } = await db
        .from("payments")
        .select("id")
        .eq("user_id", me.id)
        .eq("method", "telebirr")
        .eq("status", "pending")
        .limit(1);

      if (pend?.length) {
        return json({ error: "already_pending" }, 409);
      }

      const ext = m[1].split("/")[1];
      const path = `${me.id}/${crypto.randomUUID()}.${ext}`;

      const up = await db.storage
        .from("receipts")
        .upload(path, bytes, { contentType: m[1] });

      if (up.error) {
        return json({ error: "upload_failed: " + up.error.message }, 500);
      }

      const { data: pay, error: pErr } = await db
        .from("payments")
        .insert({
          user_id: me.id,
          plan_id: pl.id,
          method: "telebirr",
          amount: pl.price_etb,
          currency: "ETB",
          status: "pending",
          receipt_path: path,
        })
        .select("id")
        .single();

      if (pErr) {
        return json({ error: "payment_failed: " + pErr.message }, 500);
      }

      // Ping the admin(s) on Telegram (admin must have started the bot once).
      for (const id of ADMINS) {
        tg("sendMessage", {
          chat_id: id,
          text: `🧾 New Telebirr receipt: ${me.name} - ${pl.price_etb} ETB (${pl.id}). Open Tebesa -> Admin to approve.`,
        }).catch(() => {});
      }

      return json({ ok: true, payment: pay.id });
    }

    // Telegram Stars: create an invoice link.
    if (action === "stars_invoice") {
      const { plan } = body;
      if (typeof plan !== "string" || plan.length > 40) return json({ error: "bad_plan" }, 400);

      const { data: pl } = await db
        .from("plans")
        .select("*")
        .eq("id", plan)
        .eq("active", true)
        .maybeSingle();

      if (!pl) return json({ error: "bad_plan" }, 400);
      // Telegram needs a whole number of Stars (1..10000). Never send an invoice without a price.
      if (!Number.isInteger(Number(pl.price_stars)) || Number(pl.price_stars) < 1 || Number(pl.price_stars) > 10000) {
        return json({ error: "stars_price_missing" }, 400);
      }

      const { data: pay, error: pErr } = await db
        .from("payments")
        .insert({
          user_id: me.id,
          plan_id: pl.id,
          method: "stars",
          amount: pl.price_stars,
          currency: "XTR",
          status: "pending",
        })
        .select("id")
        .single();

      if (pErr) {
        return json({ error: "payment_failed: " + pErr.message }, 500);
      }

      const label = plan.charAt(0).toUpperCase() + plan.slice(1);

      const res = await tg("createInvoiceLink", {
        title: `Tebesa Gold · ${label}`,
        description: `${pl.days} day${pl.days > 1 ? "s" : ""} of Tebesa Gold`,
        payload: String(pay.id),
        currency: "XTR",
        prices: [{ label: `Gold ${label}`, amount: pl.price_stars }],
      });

      if (!res.ok) {
        await db
          .from("payments")
          .update({
            status: "failed",
            note: String(res.description),
          })
          .eq("id", pay.id);

        return json({ error: "invoice_failed: " + res.description }, 502);
      }

      return json({ url: res.result, payment: pay.id });
    }

    // Delete account: remove Storage files, then database rows.
    if (action === "delete_account") {
      if (body.confirm !== true) {
        return json({ error: "confirm_required" }, 400);
      }

      // 1. Storage files:
      // (a) files referenced by photo URLs
      // (b) files under <user id>/ in these buckets
      const byBucket: Record<string, Set<string>> = {};

      const add = (bucket: string, path: string) =>
        (byBucket[bucket] ??= new Set()).add(path);

      const { data: ph } = await db
        .from("photos")
        .select("url")
        .eq("user_id", me.id);

      for (const p of ph ?? []) {
        const m =
          /\/storage\/v1\/object\/(?:public|sign|authenticated)\/([^/]+)\/([^?]+)/.exec(
            String(p.url ?? "")
          );

        if (m) add(m[1], decodeURIComponent(m[2]));
      }

      for (const bucket of ["photos", "receipts"]) {
        const { data: files } = await db.storage
          .from(bucket)
          .list(me.id, { limit: 1000 });

        for (const f of files ?? []) {
          add(bucket, `${me.id}/${f.name}`);
        }
      }

      for (const [bucket, paths] of Object.entries(byBucket)) {
        const { error: rmErr } = await db.storage
          .from(bucket)
          .remove([...paths]);

        if (rmErr) {
          console.warn("storage remove failed", bucket, rmErr.message);
        }
      }

      // 2. Delete database rows:
      // swipes, matches, blocks, notifications, photos,
      // subscriptions, payments, chat, and profile.
      const { error: delErr } = await db.rpc("delete_user_account", {
        p_user_id: me.id,
        p_reason: String(body.reason ?? "").slice(0, 100),
      });

      if (delErr) {
        return json({ error: "delete_failed: " + delErr.message }, 500);
      }

      return json({ ok: true });
    }

    // ---------- ADMIN ----------
    if (typeof action === "string" && action.startsWith("admin_")) {
      if (!isAdmin(tgu.id)) return json({ error: "forbidden" }, 403);

      // Telebirr receipts by status (pending / approved / rejected),
      // with temporary (10 min) image links and tab counts.
      if (action === "admin_list") {
        const st = ["pending", "approved", "rejected"].includes(body.status)
          ? body.status : "pending";

        const { data: rows, error: lErr } = await db.from("payments")
          .select("id,user_id,plan_id,amount,currency,receipt_path,created_at,reviewed_at,note")
          .eq("method", "telebirr").eq("status", st)
          .order("created_at", { ascending: st === "pending" }).limit(50);
        if (lErr) return json({ error: "db_list: " + lErr.message }, 500);

        const items = [];
        for (const p of rows ?? []) {
          const { data: u } = await db.from("users")
            .select("name,telegram_id").eq("id", p.user_id).maybeSingle();
          const { data: s } = p.receipt_path
            ? await db.storage.from("receipts").createSignedUrl(p.receipt_path, 600)
            : { data: null };
          items.push({
            id: p.id, plan: p.plan_id, amount: p.amount, currency: p.currency,
            at: p.created_at, reviewed_at: p.reviewed_at, note: p.note,
            name: u?.name ?? "?", telegram_id: u?.telegram_id,
            receipt_url: s?.signedUrl ?? "",
          });
        }

        const counts: Record<string, number> = {};
        for (const k of ["pending", "approved", "rejected"]) {
          const { count } = await db.from("payments")
            .select("id", { count: "exact", head: true })
            .eq("method", "telebirr").eq("status", k);
          counts[k] = count ?? 0;
        }
        return json({ items, counts, status: st });
      }

      // Approve receipt -> give / extend Gold.
      if (action === "admin_approve") {
        if (!isUuid(body.payment) && !/^\d{1,18}$/.test(String(body.payment ?? ""))) return json({ error: "bad_payment" }, 400);
        const { data: pay, error: upErr } = await db.from("payments")
          .update({ status: "approved", reviewed_at: new Date().toISOString() })
          .eq("id", body.payment).eq("status", "pending").eq("method", "telebirr")
          .select("id,user_id,plan_id").maybeSingle();
        if (upErr) return json({ error: "db_payments: " + upErr.message }, 500);
        if (!pay) return json({ error: "already_processed" }, 409);

        const { data: pl } = await db.from("plans")
          .select("days").eq("id", pay.plan_id).maybeSingle();
        if (!pl) return json({ error: "bad_plan" }, 400);

        let until: string;
        try {
          until = await grantGold(pay.user_id, pl.days);
        } catch (e) {
          // Put the receipt back to pending so you can retry.
          await db.from("payments").update({ status: "pending" }).eq("id", pay.id);
          return json({ error: String((e as Error).message ?? e) }, 500);
        }
        await notifyUser(pay.user_id, "gold",
          `🌟 Tebesa Gold is active until ${until.slice(0, 10)}. Enjoy!`);
        return json({ ok: true, until });
      }

      // Reject receipt.
      if (action === "admin_reject") {
        if (!isUuid(body.payment) && !/^\d{1,18}$/.test(String(body.payment ?? ""))) return json({ error: "bad_payment" }, 400);
        const reason = String(body.reason ?? "Receipt could not be verified").slice(0, 200);
        const { data: pay, error: upErr } = await db.from("payments")
          .update({ status: "rejected", note: reason, reviewed_at: new Date().toISOString() })
          .eq("id", body.payment).eq("status", "pending")
          .select("id,user_id").maybeSingle();
        if (upErr) return json({ error: "db_payments: " + upErr.message }, 500);
        if (!pay) return json({ error: "already_processed" }, 409);
        await notifyUser(pay.user_id, "gold",
          `Your Telebirr receipt was not approved: ${reason}. Please upload a clear receipt again.`);
        return json({ ok: true });
      }

      // New users who joined the app (newest first). `since` (ISO time) hides
      // everything older, which is how the admin "Clear history" button works.
      if (action === "admin_new_users") {
        const since = typeof body.since === "string" && !Number.isNaN(Date.parse(body.since))
          ? new Date(body.since).toISOString() : null;
        const lim = Math.min(Math.max(Math.floor(Number(body.limit)) || 50, 1), 200);

        let q = db.from("users")
          .select("id,telegram_id,name,gender,city,created_at")
          .order("created_at", { ascending: false }).limit(lim);
        if (since) q = q.gt("created_at", since);
        const { data: rows, error: nErr } = await q;
        if (nErr) return json({ error: "db_new_users: " + nErr.message }, 500);

        let cq = db.from("users").select("id", { count: "exact", head: true });
        if (since) cq = cq.gt("created_at", since);
        const { count: total } = await cq;

        const dayAgo = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
        const { count: today } = await db.from("users")
          .select("id", { count: "exact", head: true }).gt("created_at", dayAgo);

        return json({
          users: (rows ?? []).map((u: any) => ({
            id: u.id, telegram_id: u.telegram_id, name: u.name ?? "?",
            gender: u.gender ?? "", city: u.city ?? "", at: u.created_at,
          })),
          total: total ?? 0, today: today ?? 0, now: new Date().toISOString(),
        });
      }

      // Manual grant by Telegram ID (e.g. receipt sent to @tebesaadmin).
      if (action === "admin_grant") {
        if (!Number.isSafeInteger(body.telegram_id)) return json({ error: "bad_telegram_id" }, 400);
        const days = Math.min(Math.max(Math.floor(Number(body.days)) || 0, 1), 365);
        const { data: u } = await db.from("users")
          .select("id").eq("telegram_id", body.telegram_id).maybeSingle();
        if (!u) return json({ error: "user_not_found" }, 404);
        const until = await grantGold(u.id, days);
        await notifyUser(u.id, "gold", `🌟 Tebesa Gold is active until ${until.slice(0, 10)}. Enjoy!`);
        return json({ ok: true, until });
      }

      // End Gold now (refund / abuse).
      if (action === "admin_revoke") {
        if (!Number.isSafeInteger(body.telegram_id)) return json({ error: "bad_telegram_id" }, 400);
        const { data: u } = await db.from("users")
          .select("id").eq("telegram_id", body.telegram_id).maybeSingle();
        if (!u) return json({ error: "user_not_found" }, 404);
        await db.from("subscriptions")
          .update({ expires_at: new Date().toISOString(), expired_notified: true })
          .eq("user_id", u.id);
        return json({ ok: true });
      }
    }

    return json({ error: "unknown_action" }, 400);
  } catch (e) {
    console.error("unhandled", e);
    return json({ error: "server_error" }, 500);
  }
});