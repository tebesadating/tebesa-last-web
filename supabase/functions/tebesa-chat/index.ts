// Supabase Edge Function: tebesa-chat
// Real 1:1 chat for matched users. Same Telegram initData auth as tebesa-app / tebesa-profile.
// Secrets: BOT_TOKEN (already set). Optional: APP_URL = your Mini App link, so the Telegram
// notification gets an "Open Tebesa" button.
//
// Actions (all POST JSON with { action, initData, ... }):
//   inbox    -> { threads: { [peerId]: {last, lastAt, lastFromMe, unread} }, unread }
//   history  { target }          -> { messages, peer: {online} }
//   send     { target, text }    -> { ok, message }
//   read     { target }          -> { ok }
//   clear    { target }          -> { ok }   (delete chat for me only)
//   block    { target }          -> { ok }
//   unblock  { target }          -> { ok }
//   blocked                      -> { blocked: [{id,name,image,date}] }
//   report   { target, reason }  -> { ok }   (no match needed)
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const BOT_TOKEN = Deno.env.get("BOT_TOKEN") ?? "";
const APP_URL = Deno.env.get("APP_URL") ?? "";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, s = 200) => {
  if (s >= 400 && s < 500) console.warn("client error", s, (b as any)?.error ?? "");
  return new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
};

const MAX_LEN = 2000;
const MAX_PER_MINUTE = 30;
const ONLINE_MS = 5 * 60 * 1000;
// Gold members can send this many messages per day to people they have not matched with.
const PREMATCH_PER_DAY = Number(Deno.env.get("PREMATCH_PER_DAY") ?? "3");
const TZ_OFFSET_MS = 3 * 3600_000; // Addis Ababa, UTC+3
const dayStart = () => {
  const local = Date.now() + TZ_OFFSET_MS;
  return new Date(Math.floor(local / 86400000) * 86400000 - TZ_OFFSET_MS).toISOString();
};

// ---- Telegram initData verification (same as the other functions) ----
const enc = new TextEncoder();
async function hmac(key: ArrayBuffer | Uint8Array, msg: string) {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
const hex = (u: Uint8Array) => [...u].map((b) => b.toString(16).padStart(2, "0")).join("");
// Accepts BOTH Telegram Mini App initData (24 h) and Telegram Login Widget data used by the
// Android app / website (30 days). Same rules as rapid-processor. Each uses its own HMAC key.
async function tgUser(initData: string) {
  const p = new URLSearchParams(initData);
  const hash = p.get("hash");
  if (!hash || !BOT_TOKEN) return null;
  p.delete("hash");
  const dcs = [...p.entries()].map(([k, v]) => `${k}=${v}`).sort().join("\n");
  const isWidget = !p.has("user") && p.has("id");
  const secret = isWidget
    ? await crypto.subtle.digest("SHA-256", enc.encode(BOT_TOKEN))
    : await hmac(enc.encode("WebAppData"), BOT_TOKEN);
  if (hex(await hmac(secret, dcs)) !== hash) return null;
  const maxAge = isWidget ? 30 * 86400 : 86400;
  if (Date.now() / 1000 - Number(p.get("auth_date") ?? 0) > maxAge) return null;
  try {
    if (isWidget) {
      const id = Number(p.get("id"));
      return Number.isSafeInteger(id) && id > 0
        ? { id, first_name: p.get("first_name") ?? "", username: p.get("username") ?? undefined }
        : null;
    }
    return JSON.parse(p.get("user") ?? "null");
  } catch { return null; }
}

class HttpError extends Error {
  constructor(public code: string, public status = 400) { super(code); }
}

// ---- helpers ----
async function isBlocked(a: string, b: string) {
  const { data } = await db.from("blocks").select("blocker")
    .or(`and(blocker.eq.${a},blocked.eq.${b}),and(blocker.eq.${b},blocked.eq.${a})`).limit(1);
  return (data ?? []).length > 0;
}

async function isMatch(a: string, b: string) {
  const { data } = await db.from("swipes").select("swiper")
    .in("swiper", [a, b]).in("target", [a, b]).eq("action", "like");
  return new Set((data ?? []).map((s) => s.swiper)).size === 2;
}

async function isGold(userId: string) {
  const { data } = await db.from("subscriptions").select("expires_at").eq("user_id", userId).maybeSingle();
  return !!data?.expires_at && new Date(data.expires_at).getTime() > Date.now();
}

async function hasThread(a: string, b: string) {
  const { data } = await db.from("messages").select("id")
    .or(`and(sender.eq.${a},recipient.eq.${b}),and(sender.eq.${b},recipient.eq.${a})`).limit(1);
  return (data ?? []).length > 0;
}

/** People `me` has a mutual like with. */
async function matchedSet(meId: string) {
  const [{ data: out }, { data: inc }] = await Promise.all([
    db.from("swipes").select("target").eq("swiper", meId).eq("action", "like"),
    db.from("swipes").select("swiper").eq("target", meId).eq("action", "like"),
  ]);
  const liked = new Set((out ?? []).map((s) => s.target));
  return new Set((inc ?? []).map((s) => s.swiper).filter((id) => liked.has(id)));
}

/** True when `from` has written to `to` (so `to` may answer, even without a match or Plus). */
async function wroteTo(from: string, to: string) {
  const { data } = await db.from("messages").select("id").eq("sender", from).eq("recipient", to).limit(1);
  return (data ?? []).length > 0;
}

/** Messages `me` sent today to people they are not matched with (answers to people who wrote first don't count). */
async function prematchSentToday(meId: string) {
  const { data } = await db.from("messages").select("recipient")
    .eq("sender", meId).gte("created_at", dayStart()).limit(500);
  if (!data?.length) return 0;
  const matched = await matchedSet(meId);
  const others = [...new Set(data.map((m) => m.recipient).filter((r) => !matched.has(r)))];
  if (!others.length) return 0;
  const { data: wrote } = await db.from("messages").select("sender").eq("recipient", meId).in("sender", others).limit(1000);
  const answered = new Set((wrote ?? []).map((m) => m.sender));
  return data.filter((m) => !matched.has(m.recipient) && !answered.has(m.recipient)).length;
}

/**
 * Checks that `me` may use a chat with `target`.
 * - Matched people can always chat (free and Gold).
 * - Not matched: free users get "upgrade_required"; Gold users may send up to
 *   PREMATCH_PER_DAY messages a day ("prematch_limit" after that).
 * - Anyone may answer a person who wrote to them first (free or Gold, no daily limit; 2026-12-21).
 * - Reading an existing pre-match conversation is allowed for both sides.
 */
async function requireChannel(me: any, target: unknown, sending = false) {
  if (typeof target !== "string" || !target || target === me.id) throw new HttpError("bad_target");
  const { data: peer } = await db.from("users").select("id,telegram_id,name,status,last_seen")
    .eq("id", target).maybeSingle();
  if (!peer || ["banned", "deleted", "suspended"].includes(peer.status ?? "")) throw new HttpError("not_found", 404);
  if (await isBlocked(me.id, peer.id)) throw new HttpError("blocked", 403);
  if (await isMatch(me.id, peer.id)) return { peer, matched: true };
  // Unmatched (tebesa-social "unmatch"): nobody can read or write this chat until they match again.
  if (await wasUnmatched(me.id, peer.id)) throw new HttpError("unmatched", 403);

  const gold = await isGold(me.id);
  if (sending) {
    if (await wroteTo(peer.id, me.id)) return { peer, matched: false };
    if (!gold) throw new HttpError("upgrade_required", 403);
    if ((await prematchSentToday(me.id)) >= PREMATCH_PER_DAY) throw new HttpError("prematch_limit", 429);
    return { peer, matched: false };
  }
  if (gold || (await hasThread(me.id, peer.id))) return { peer, matched: false };
  throw new HttpError("not_matched", 403);
}

async function wasUnmatched(a: string, b: string) {
  const [x, y] = [a, b].sort();
  const { data } = await db.from("unmatches").select("user_a").eq("user_a", x).eq("user_b", y).maybeSingle();
  return !!data;
}

async function clearedAt(me: string, peer: string): Promise<string | null> {
  const { data } = await db.from("chat_clears").select("cleared_at").eq("user_id", me).eq("peer_id", peer).maybeSingle();
  return data?.cleared_at ?? null;
}

async function notifyTelegram(chatId: number, name: string) {
  if (!BOT_TOKEN || !chatId) return;
  try {
    const body: Record<string, unknown> = {
      chat_id: chatId,
      text: `💬 ${name} sent you a message on Tebesa`,
    };
    if (APP_URL) body.reply_markup = { inline_keyboard: [[{ text: "Open Tebesa", web_app: { url: APP_URL } }]] };
    await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
  } catch (e) { console.warn("notify failed", e); }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    let body: any;
    try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400); }
    if (!body || typeof body !== "object") return json({ error: "bad_request" }, 400);
    const { action, initData, target, text } = body;
    const tg = await tgUser(initData ?? "");
    if (!tg?.id) return json({ error: "unauthorized" }, 401);

    const { data: me } = await db.from("users").select("id,name,status").eq("telegram_id", tg.id).maybeSingle();
    if (me && ["banned", "deleted", "suspended"].includes(me.status ?? "")) return json({ error: "account_restricted" }, 403);
    if (!me) {
      // Profile not created yet: answer polling calls with an empty result (200), not 404.
      if (action === "inbox") return json({ threads: {}, unread: 0, peers: {}, no_profile: true });
      if (action === "blocked") return json({ blocked: [], no_profile: true });
      return json({ error: "no_profile" }, 403);
    }
    // keep "online now" honest
    db.from("users").update({ last_seen: new Date().toISOString() }).eq("id", me.id).then(() => {}, () => {});

    // ---------- inbox ----------
    if (action === "inbox") {
      const [{ data: rows }, { data: clears }, { data: unm }, matched] = await Promise.all([
        db.from("messages").select("sender,recipient,body,created_at,read_at")
          .or(`sender.eq.${me.id},recipient.eq.${me.id}`)
          .order("created_at", { ascending: false }).limit(1000),
        db.from("chat_clears").select("peer_id,cleared_at").eq("user_id", me.id),
        db.from("unmatches").select("user_a,user_b").or(`user_a.eq.${me.id},user_b.eq.${me.id}`),
        matchedSet(me.id),
      ]);
      const cleared: Record<string, string> = {};
      (clears ?? []).forEach((c) => (cleared[c.peer_id] = c.cleared_at));
      // Unmatched people (and not matched again) don't appear in the inbox.
      const gone = new Set((unm ?? []).map((u) => (u.user_a === me.id ? u.user_b : u.user_a)).filter((id) => !matched.has(id)));
      const threads: Record<string, { last: string; lastAt: string; lastFromMe: boolean; unread: number }> = {};
      let unread = 0;
      for (const m of rows ?? []) {
        const peer = m.sender === me.id ? m.recipient : m.sender;
        if (gone.has(peer)) continue;
        if (cleared[peer] && m.created_at <= cleared[peer]) continue;
        const t = (threads[peer] ??= { last: m.body, lastAt: m.created_at, lastFromMe: m.sender === me.id, unread: 0 });
        if (m.recipient === me.id && !m.read_at) { t.unread++; unread++; }
      }
      // Profiles for conversations with people who are not matches (Gold pre-match messages).
      const extraIds = Object.keys(threads).filter((id) => !matched.has(id));
      const peers: Record<string, { id: string; name: string; image: string; request: true }> = {};
      if (extraIds.length) {
        const [{ data: us }, { data: ph }] = await Promise.all([
          db.from("users").select("id,name,status").in("id", extraIds),
          db.from("photos").select("user_id,url,position").in("user_id", extraIds).order("position"),
        ]);
        const img: Record<string, string> = {};
        (ph ?? []).forEach((p) => { img[p.user_id] ??= p.url; });
        (us ?? []).filter((u) => !["banned", "deleted", "suspended"].includes(u.status ?? ""))
          .forEach((u) => { peers[u.id] = { id: u.id, name: u.name ?? "Tebesa member", image: img[u.id] ?? "", request: true }; });
      }
      return json({ threads, unread, peers });
    }

    // ---------- blocked list ----------
    if (action === "blocked") {
      const { data: bl } = await db.from("blocks").select("blocked,created_at").eq("blocker", me.id)
        .order("created_at", { ascending: false });
      const ids = (bl ?? []).map((b) => b.blocked);
      if (!ids.length) return json({ blocked: [] });
      const [{ data: us }, { data: ph }] = await Promise.all([
        db.from("users").select("id,name").in("id", ids),
        db.from("photos").select("user_id,url,position").in("user_id", ids).order("position"),
      ]);
      const img: Record<string, string> = {};
      (ph ?? []).forEach((p) => { img[p.user_id] ??= p.url; });
      const name: Record<string, string> = {};
      (us ?? []).forEach((u) => (name[u.id] = u.name));
      return json({
        blocked: (bl ?? []).map((b) => ({ id: b.blocked, name: name[b.blocked] ?? "Tebesa member", image: img[b.blocked] ?? "", date: b.created_at })),
      });
    }

    // ---------- block / unblock (don't require a match) ----------
    if (action === "block" || action === "unblock") {
      if (typeof target !== "string" || !target || target === me.id) throw new HttpError("bad_target");
      if (action === "block") {
        const { error } = await db.from("blocks").upsert({ blocker: me.id, blocked: target });
        if (error) throw error;
      } else {
        const { error } = await db.from("blocks").delete().eq("blocker", me.id).eq("blocked", target);
        if (error) throw error;
      }
      return json({ ok: true });
    }

    // ---------- report a user (doesn't require a match) ----------
    if (action === "report") {
      if (typeof target !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(target) || target === me.id) {
        throw new HttpError("bad_target");
      }
      const reason = String(body.reason ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, 100);
      if (!reason) throw new HttpError("empty");
      // at most 10 reports per hour per person
      const { count: recent } = await db.from("reports").select("id", { count: "exact", head: true })
        .eq("reporter", me.id).gte("created_at", new Date(Date.now() - 3600_000).toISOString());
      if ((recent ?? 0) >= 10) throw new HttpError("rate_limited", 429);
      const { data: who } = await db.from("users").select("id").eq("id", target).maybeSingle();
      if (!who) throw new HttpError("not_found", 404);
      const { error } = await db.from("reports").insert({ reporter: me.id, reported: target, reason });
      if (error) throw error;
      return json({ ok: true });
    }

    // ---------- everything below needs a match (or Gold pre-match access) ----------
    const { peer, matched } = await requireChannel(me, target, action === "send");

    if (action === "history") {
      const since = await clearedAt(me.id, peer.id);
      let q = db.from("messages").select("id,sender,body,created_at,read_at")
        .or(`and(sender.eq.${me.id},recipient.eq.${peer.id}),and(sender.eq.${peer.id},recipient.eq.${me.id})`)
        .order("created_at", { ascending: false }).limit(100);
      if (since) q = q.gt("created_at", since);
      const { data, error } = await q;
      if (error) throw error;
      // Privacy (saved by tebesa-social): "Seen" ticks only when BOTH people share read receipts;
      // "online" only when the other person shows it and is not in ghost mode.
      const { data: pv } = await db.from("users").select("id,read_receipts,show_online,ghost_mode").in("id", [me.id, peer.id]);
      const pm = pv?.find((u) => u.id === me.id), pp = pv?.find((u) => u.id === peer.id);
      const receipts = pm?.read_receipts !== false && pp?.read_receipts !== false;
      const messages = (data ?? []).reverse().map((m) => ({
        id: m.id, from: m.sender === me.id ? "me" : "them", text: m.body, ts: m.created_at,
        read: m.sender === me.id ? receipts && !!m.read_at : !!m.read_at,
      }));
      const online = pp?.show_online !== false && pp?.ghost_mode !== true &&
        !!peer.last_seen && Date.now() - new Date(peer.last_seen).getTime() < ONLINE_MS;
      return json({ messages, peer: { online }, matched });
    }

    if (action === "send") {
      const body = String(text ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim();
      if (!body) throw new HttpError("empty");
      if (body.length > MAX_LEN) throw new HttpError("too_long");

      const { count } = await db.from("messages").select("id", { count: "exact", head: true })
        .eq("sender", me.id).gte("created_at", new Date(Date.now() - 60_000).toISOString());
      if ((count ?? 0) >= MAX_PER_MINUTE) throw new HttpError("rate_limited", 429);

      // Only ping Telegram for the first unread message so we never spam.
      const { count: pending } = await db.from("messages").select("id", { count: "exact", head: true })
        .eq("sender", me.id).eq("recipient", peer.id).is("read_at", null);

      const { data: msg, error } = await db.from("messages")
        .insert({ sender: me.id, recipient: peer.id, body }).select("id,created_at").single();
      if (error) throw error;

      if (!pending) notifyTelegram(peer.telegram_id, String(me.name ?? "Someone").split(" ")[0]);
      return json({ ok: true, message: { id: msg.id, from: "me", text: body, ts: msg.created_at, read: false } });
    }

    if (action === "read") {
      await db.from("messages").update({ read_at: new Date().toISOString() })
        .eq("sender", peer.id).eq("recipient", me.id).is("read_at", null);
      return json({ ok: true });
    }

    if (action === "clear") {
      const { error } = await db.from("chat_clears")
        .upsert({ user_id: me.id, peer_id: peer.id, cleared_at: new Date().toISOString() });
      if (error) throw error;
      return json({ ok: true });
    }

    return json({ error: "unknown_action" }, 400);
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.code }, e.status);
    console.error(e);
    return json({ error: "server_error" }, 500);
  }
});
