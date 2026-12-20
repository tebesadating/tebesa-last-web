// Run: deno run test-social.ts   (fn.ts = index.ts without Deno.serve/createClient/env)
import { handle, dayStart } from "./fn.ts";
import { createHmac } from "node:crypto";
const BOT = "123:abc", NOW = Date.UTC(2026, 11, 16, 12);
const U = (n: number) => `00000000-0000-0000-0000-00000000000${n}`;
const iso = (ms: number) => new Date(ms).toISOString();
const T: Record<string, any[]> = {
  users: [
    { id: U(1), telegram_id: 11, name: "Abel Tesfaye", status: "active", read_receipts: true, show_online: true, ghost_mode: false, last_seen: iso(NOW - 60_000) },
    { id: U(2), telegram_id: 22, name: "Selam", status: "active", read_receipts: true, show_online: true, ghost_mode: false, last_seen: iso(NOW - 60_000) },
    { id: U(3), telegram_id: 33, name: "Hidden", status: "active", read_receipts: true, show_online: false, ghost_mode: false, last_seen: iso(NOW - 60_000) },
    { id: U(4), telegram_id: 44, name: "Old", status: "active", read_receipts: true, show_online: true, ghost_mode: false, last_seen: iso(NOW - 3600_000) },
    { id: U(5), telegram_id: 55, name: "Banned", status: "banned", read_receipts: true, show_online: true, ghost_mode: false, last_seen: iso(NOW) },
    { id: U(6), telegram_id: 66, name: "Ghost", status: "active", read_receipts: true, show_online: true, ghost_mode: true, last_seen: iso(NOW) },
    { id: U(7), telegram_id: 77, name: "Blocker", status: "active", read_receipts: true, show_online: true, ghost_mode: false, last_seen: iso(NOW) },
  ],
  photos: [{ user_id: "00000000-0000-0000-0000-000000000001", url: "https://x/a.jpg", position: 0 }], subscriptions: [], swipes: [], matches: [], unmatches: [], chat_clears: [], super_likes: [], blocks: [{ blocker: U(7), blocked: U(1) }],
};
const keyOf = (t: string, r: any, oc?: string) => (oc ?? (t === "swipes" ? "swiper,target" : t === "chat_clears" ? "user_id,peer_id" : t === "unmatches" ? "user_a,user_b" : t === "subscriptions" ? "user_id" : "id")).split(",").map((k) => r[k]).join("|");
function from(t: string) {
  const rows = T[t] ??= []; const f: ((r: any) => boolean)[] = []; let op = "select", payload: any = null, oc: string | undefined, lim = 1e9, ocol = "", desc = false;
  const run = () => {
    let m = rows.filter((r) => f.every((g) => g(r)));
    if (op === "insert") { for (const r of [].concat(payload)) { if (t === "super_likes" && rows.some((x) => x.sender === (r as any).sender && x.target === (r as any).target)) return { data: null, error: { code: "23505" } }; rows.push({ ...(r as any) }); } return { data: payload, error: null }; }
    if (op === "upsert") { for (const r of [].concat(payload)) { const ex = rows.find((x) => keyOf(t, x, oc) === keyOf(t, r, oc)); if (ex) Object.assign(ex, r); else rows.push({ ...(r as any) }); } return { data: payload, error: null }; }
    if (op === "update") { m.forEach((r) => Object.assign(r, payload)); return { data: m, error: null }; }
    if (op === "delete") { for (const r of m) rows.splice(rows.indexOf(r), 1); return { data: m, error: null }; }
    if (ocol) m = [...m].sort((a, b) => (a[ocol] < b[ocol] ? -1 : 1) * (desc ? -1 : 1));
    return { data: m.slice(0, lim), error: null };
  };
  const q: any = {
    select() { return q; }, insert(p: any) { op = "insert"; payload = p; return q; }, update(p: any) { op = "update"; payload = p; return q; },
    upsert(p: any, o?: any) { op = "upsert"; payload = p; oc = o?.onConflict; return q; }, delete() { op = "delete"; return q; },
    eq(k: string, v: any) { f.push((r) => r[k] === v); return q; }, in(k: string, v: any[]) { f.push((r) => v.includes(r[k])); return q; },
    gte(k: string, v: any) { f.push((r) => r[k] >= v); return q; }, lt(k: string, v: any) { f.push((r) => r[k] < v); return q; },
    lte(k: string, v: any) { f.push((r) => r[k] <= v); return q; }, gt(k: string, v: any) { f.push((r) => r[k] > v); return q; },
    or(expr: string) { // only the two shapes used: blocks pair check and "blocker.eq.X,blocked.eq.X"
      const pairs = [...expr.matchAll(/and\(blocker\.eq\.([\w-]+),blocked\.eq\.([\w-]+)\)/g)];
      if (pairs.length) f.push((r) => pairs.some((p) => r.blocker === p[1] && r.blocked === p[2]));
      else { const id = /blocker\.eq\.([\w-]+)/.exec(expr)![1]; f.push((r) => r.blocker === id || r.blocked === id); }
      return q; },
    order(c: string, o: any) { ocol = c; desc = o?.ascending === false; return q; }, limit(n: number) { lim = n; return q; },
    maybeSingle() { const r = run(); return Promise.resolve({ data: r.data?.[0] ?? null, error: r.error }); },
    single() { const r = run(); return Promise.resolve({ data: r.data?.[0] ?? null, error: r.error }); },
    then(res: any, rej: any) { return Promise.resolve(run()).then(res, rej); },
  };
  return q;
}
// fake rapid-processor "swipe": checks it was signed for the right Telegram user and records the like
const rpCalls: any[] = []; let rpReply: any = null;
const fetchFn = (async (url: string, init: any) => {
  const b = JSON.parse(init.body); rpCalls.push({ url, b });
  if (rpReply) return new Response(JSON.stringify(rpReply.body), { status: rpReply.status });
  const uid = JSON.parse(new URLSearchParams(b.initData).get("user")!).id;
  const me = T.users.find((u) => u.telegram_id === uid)!;
  T.swipes.push({ swiper: me.id, target: b.target, action: "like", created_at: iso(NOW) });
  const back = T.swipes.find((s) => s.swiper === b.target && s.target === me.id && s.action === "like");
  if (back) T.matches.push({ user_a: [me.id, b.target].sort()[0], user_b: [me.id, b.target].sort()[1], created_at: iso(NOW) });
  return new Response(JSON.stringify({ ok: true, matched: !!back }), { status: 200 });
}) as unknown as typeof fetch;
const sent: any[] = [];
const removed: string[] = []; let rmError: any = null;
const storage = { from: (_b: string) => ({ remove: async (paths: string[]) => { if (rmError) return { data: null, error: rmError }; removed.push(...paths); return { data: paths, error: null }; } }) };
const env = () => ({ db: { from, storage }, botToken: BOT, sbUrl: "https://x.supabase.co", serviceKey: "svc", fetchFn, tg: async (_m: string, b: any) => { sent.push(b); }, now: () => NOW });
function initData(id: number) {
  const p = new URLSearchParams(); p.set("auth_date", String(Math.floor(Date.now() / 1000))); p.set("user", JSON.stringify({ id }));
  const dcs = [...p.entries()].map(([k, v]) => `${k}=${v}`).sort().join("\n");
  p.set("hash", createHmac("sha256", createHmac("sha256", "WebAppData").update(BOT).digest()).update(dcs).digest("hex")); return p.toString();
}
const call = async (tg: number | null, b: any) => { const r = await handle(new Request("http://x", { method: "POST", body: JSON.stringify(tg ? { ...b, initData: initData(tg) } : b) }), env()); return [r.status, await r.json()] as [number, any]; };
let fails = 0; const ok = (c: boolean, m: string, x?: unknown) => { if (c) console.log("ok", m); else { fails++; console.error("FAIL", m, x ?? ""); } };

ok((await call(null, { action: "privacy_get" }))[0] === 401, "no sign-in refused");
ok((await call(55, { action: "privacy_get" }))[1].error === "account_restricted", "banned refused");
ok((await call(11, { action: "privacy_set", read_receipts: false }))[1].read_receipts === false && T.users[0].read_receipts === false, "privacy saved on server");
ok((await call(11, { action: "privacy_get" }))[1].show_online === true, "privacy_get");
ok((await call(11, { action: "privacy_set" }))[0] === 400, "empty privacy_set refused");
const [, pr] = await call(11, { action: "presence", ids: [U(2), U(3), U(4), U(5), U(6), U(7), "bad"] });
ok(JSON.stringify(Object.keys(pr.online)) === JSON.stringify([U(2)]), "presence: only allowed, recent, not ghost/banned/blocked", pr);
// super likes
let [st, out] = await call(11, { action: "superlike", target: U(2) });
ok(st === 200 && out.ok && out.matched === false && out.left === 0, "free member: 1 super like", out);
ok(rpCalls[0].b.action === "swipe" && rpCalls[0].b.dir === "like" && rpCalls[0].url.endsWith("/rapid-processor"), "like goes through rapid-processor");
ok(sent.some((m) => m.chat_id === 22 && /Abel super liked you/.test(m.text)), "target told on Telegram (first name only)");
ok((await call(11, { action: "superlike", target: U(4) }))[1].error === "super_limit", "second free super like today refused");
T.subscriptions.push({ user_id: U(1), expires_at: iso(NOW + 86400000) });
ok((await call(11, { action: "supers" }))[1].left === 4, "Plus: 5 per day (1 used)");
ok((await call(11, { action: "superlike", target: U(7) }))[1].error === "blocked", "blocked refused");
rpReply = { status: 403, body: { error: "not_eligible" } };
ok((await call(11, { action: "superlike", target: U(4) }))[1].error === "not_eligible", "rapid-processor refusal passed through, no super like saved");
ok(!T.super_likes.some((s) => s.target === U(4)), "nothing saved when like refused"); rpReply = null;
let [, sp] = await call(22, { action: "supers" });
ok(sp.ids.length === 1 && sp.ids[0] === U(1) && sp.left === 1, "target sees who super liked them", sp);
ok(sp.profiles[0].name === "Abel" && sp.profiles[0].image === "https://x/a.jpg", "super liker card (first name, photo)", sp.profiles);
// Selam likes back -> match through the normal flow (fake rapid-processor), then unmatch
await call(22, { action: "superlike", target: U(1) });
ok(T.matches.length === 1, "mutual -> match");
ok((await call(22, { action: "supers" }))[1].ids.length === 0, "answered super likes drop off the list");
ok((await call(11, { action: "unmatch", target: U(4) }))[1].error === "not_matched", "unmatch needs a match");
[st, out] = await call(11, { action: "unmatch", target: U(2) });
ok(st === 200 && out.ok && T.matches.length === 0, "unmatch removes the match", out);
ok(T.swipes.find((s) => s.swiper === U(1) && s.target === U(2)).action === "pass", "my like became a pass");
ok(T.unmatches.length === 1 && T.unmatches[0].by_user === U(1), "unmatch recorded");
ok(T.chat_clears.length === 2 && T.chat_clears.every((c) => c.cleared_at === iso(NOW)), "chat hidden for both");
ok(T.super_likes.length === 0, "super likes between them removed");
ok(dayStart(Date.UTC(2026, 11, 16, 22)) === "2026-12-16T21:00:00.000Z", "day starts at midnight Addis time");
// ---- daily Plus reminders (cron_expiry) ----
const DAY = 86400000;
T.cron_nonces = [{ nonce: "a".repeat(48), created_at: iso(NOW - 60_000) }, { nonce: "b".repeat(48), created_at: iso(NOW - 3600_000) }];
T.notifications = [];
T.subscriptions = [
  { user_id: U(1), expires_at: iso(NOW + 2 * DAY), reminded: false, expired_notified: false },   // ends in 2 days -> reminder
  { user_id: U(2), expires_at: iso(NOW - DAY), reminded: true, expired_notified: false },          // ended yesterday -> told
  { user_id: U(3), expires_at: iso(NOW - 20 * DAY), reminded: true, expired_notified: false },     // ended long ago -> only marked
  { user_id: U(4), expires_at: iso(NOW + 20 * DAY), reminded: false, expired_notified: false },    // not yet
];
sent.length = 0;
ok((await call(null, { action: "cron_expiry", nonce: "c".repeat(48) }))[0] === 401, "cron: unknown code refused");
ok((await call(null, { action: "cron_expiry", nonce: "b".repeat(48) }))[0] === 401, "cron: old code refused");
let [cs, co] = await call(null, { action: "cron_expiry", nonce: "a".repeat(48) });
ok(cs === 200 && co.reminded === 1 && co.ended === 1 && co.marked === 1, "cron: reminder + ended + marked", co);
ok(T.notifications.length === 2 && sent.length === 2 && sent.some((m) => m.chat_id === 11 && /ends on/.test(m.text)) && sent.some((m) => m.chat_id === 22 && /has ended/.test(m.text)), "cron: messages to the right people", sent);
ok(T.subscriptions.every((x) => x.user_id === U(4) ? !x.reminded : true) && T.subscriptions.filter((x) => x.expired_notified).length === 2, "cron: flags saved");
ok((await call(null, { action: "cron_expiry", nonce: "a".repeat(48) }))[0] === 401, "cron: code works only once");
// ---- height ----
ok((await call(11, { action: "profile_set", height: 172 }))[1].height === 172 && T.users[0].height_cm === 172, "height saved");
ok((await call(11, { action: "profile_set", height: 300 }))[0] === 400, "silly height refused");
ok((await call(11, { action: "privacy_get" }))[1].height === 172, "height read back");
ok(JSON.stringify((await call(22, { action: "heights", ids: [U(1), U(3)] }))[1].heights) === JSON.stringify({ [U(1)]: 172 }), "heights for cards");
T.users[0].religion = "Muslim"; T.users[0].city = "Addis Ababa"; T.users[4].religion = "Protestant";
{ const d = (await call(22, { action: "details", ids: [U(1), U(5), "bad"] }))[1].details;
  ok(d[U(1)].religion === "Muslim" && d[U(1)].city === "Addis Ababa" && d[U(1)].height === 172 && !d[U(5)], "details for cards (banned left out)"); }
ok((await call(11, { action: "profile_set", height: null }))[1].height === null && T.users[0].height_cm === null, "height cleared");
// ---- receipts clean-up (cron_receipts) ----
{
  T.payments = [
    { id: "p1", receipt_path: "u/old-approved.jpg", status: "approved", reviewed_at: iso(NOW - 4 * 86400000), created_at: iso(NOW - 5 * 86400000) },
    { id: "p2", receipt_path: "u/old-rejected.jpg", status: "rejected", reviewed_at: iso(NOW - 3.5 * 86400000), created_at: iso(NOW - 4 * 86400000) },
    { id: "p3", receipt_path: "u/new-approved.jpg", status: "approved", reviewed_at: iso(NOW - 1 * 86400000), created_at: iso(NOW - 2 * 86400000) },
    { id: "p4", receipt_path: "u/pending.jpg", status: "pending", reviewed_at: null, created_at: iso(NOW - 30 * 86400000) },
    { id: "p5", receipt_path: "u/old-no-review-time.jpg", status: "approved", reviewed_at: null, created_at: iso(NOW - 40 * 86400000) },
    { id: "p6", receipt_path: null, status: "approved", reviewed_at: iso(NOW - 9 * 86400000), created_at: iso(NOW - 9 * 86400000) },
  ];
  const bad = await (await handle(new Request("http://x", { method: "POST", body: JSON.stringify({ action: "cron_receipts", nonce: "0".repeat(48) }) }), env())).json();
  ok(bad.error === "unauthorized" && removed.length === 0, "receipts: needs a valid one-time code");
  T.cron_nonces = [{ nonce: "c".repeat(48), created_at: iso(NOW - 60_000) }];
  const r = await handle(new Request("http://x", { method: "POST", body: JSON.stringify({ action: "cron_receipts", nonce: "c".repeat(48) }) }), env());
  const out = await r.json();
  ok(r.status === 200 && out.deleted === 3, "receipts: 3 old checked receipts deleted", out);
  ok(JSON.stringify(removed.sort()) === JSON.stringify(["u/old-approved.jpg", "u/old-no-review-time.jpg", "u/old-rejected.jpg"]), "receipts: right files removed", removed);
  ok(T.payments.find((p) => p.id === "p3").receipt_path === "u/new-approved.jpg", "receipts: checked 1 day ago is kept");
  ok(T.payments.find((p) => p.id === "p4").receipt_path === "u/pending.jpg", "receipts: waiting for review is never deleted");
  ok(T.payments.find((p) => p.id === "p1").receipt_path === null && T.payments.length === 6, "receipts: payment rows kept, picture link cleared");
  ok(T.cron_nonces.length === 0, "receipts: one-time code used up");
  T.cron_nonces = [{ nonce: "d".repeat(48), created_at: iso(NOW - 60_000) }]; rmError = { message: "boom" }; removed.length = 0;
  T.payments.push({ id: "p7", receipt_path: "u/x.jpg", status: "approved", reviewed_at: iso(NOW - 5 * 86400000), created_at: iso(NOW - 5 * 86400000) });
  const o2 = await (await handle(new Request("http://x", { method: "POST", body: JSON.stringify({ action: "cron_receipts", nonce: "d".repeat(48) }) }), env())).json();
  ok(o2.failed === 1 && T.payments.find((p) => p.id === "p7").receipt_path === "u/x.jpg", "receipts: if Storage fails, the link is kept for next time", o2);
  rmError = null;
}

console.log(fails ? `${fails} FAILED` : "ALL OK"); if (fails) Deno.exit(1);
