// Run: deno run test-card.ts  (fn.ts = index.ts without Deno.serve/createClient)
import { handle, verifySignature } from "./fn.ts";
import { createHmac, createHash } from "node:crypto";
const BOT = "123:abc", WH = "whsec_test_secret", NOW = Date.UTC(2026, 11, 14, 12);
const T: Record<string, any[]> = {
  users: [{ id: "11111111-1111-1111-1111-111111111111", telegram_id: 77, status: "active" }, { id: "22222222-2222-2222-2222-222222222222", telegram_id: 88, status: "banned" }],
  plans: [{ id: "daily", days: 1, price_usd_cents: 300, active: true }, { id: "weekly", days: 7, price_usd_cents: 1000, active: true }, { id: "monthly", days: 30, price_usd_cents: 2480, active: true }],
  payments: [], subscriptions: [], notifications: [], email_identities: [{ telegram_id: 77, email: "a@b.co" }],
  app_sessions: [{ token_hash: createHash("sha256").update("a".repeat(64)).digest("hex"), telegram_id: 77, expires_at: new Date(Date.now() + 1e7).toISOString(), revoked_at: null }],
};
let seq = 0;
function from(t: string) {
  const rows = T[t]; const f: ((r: any) => boolean)[] = []; let op = "select", payload: any = null, lim = 1e9, desc = false, ocol = "";
  const run = () => {
    let m = rows.filter((r) => f.every((g) => g(r)));
    if (op === "insert") { const rs = [].concat(payload).map((r: any) => ({ id: crypto.randomUUID(), created_at: new Date(NOW + seq++).toISOString(), ...r }));
      for (const r of rs) { if (r.provider_charge_id && rows.some((x) => x.provider_charge_id === r.provider_charge_id)) return { data: null, error: { code: "23505" } }; rows.push(r); } return { data: rs, error: null }; }
    if (op === "upsert") { const r = payload; const ex = rows.find((x) => x.user_id === r.user_id); if (ex) Object.assign(ex, r); else rows.push({ ...r }); return { data: [r], error: null }; }
    if (op === "update") { if (payload.provider_charge_id && rows.some((x) => !m.includes(x) && x.provider_charge_id === payload.provider_charge_id)) return { data: null, error: { code: "23505" } }; m.forEach((r) => Object.assign(r, payload)); return { data: m, error: null }; }
    if (op === "delete") { for (const r of m) rows.splice(rows.indexOf(r), 1); return { data: m, error: null }; }
    if (ocol) m = [...m].sort((a, b) => (a[ocol] < b[ocol] ? -1 : 1) * (desc ? -1 : 1));
    return { data: m.slice(0, lim), error: null };
  };
  const q: any = {
    select() { return q; }, insert(p: any) { op = "insert"; payload = p; return q; }, update(p: any) { op = "update"; payload = p; return q; },
    upsert(p: any) { op = "upsert"; payload = p; return q; }, delete() { op = "delete"; return q; },
    eq(k: string, v: any) { f.push((r) => r[k] === v); return q; }, neq(k: string, v: any) { f.push((r) => r[k] !== v); return q; },
    gte(k: string, v: any) { f.push((r) => r[k] >= v); return q; }, order(c: string, o: any) { ocol = c; desc = o?.ascending === false; return q; },
    limit(n: number) { lim = n; return q; },
    single() { const r = run(); return Promise.resolve({ data: r.data?.[0] ?? null, error: r.error }); },
    maybeSingle() { const r = run(); return Promise.resolve({ data: r.data?.[0] ?? null, error: r.error }); },
    then(res: any, rej: any) { return Promise.resolve(run()).then(res, rej); },
  };
  return q;
}
const sent: any[] = [], orders: any[] = [];
let providerFails = false;
const fetchFn = (async (url: string, init: any) => {
  if (providerFails) return new Response(JSON.stringify({ success: false }), { status: 422 });
  const b = JSON.parse(init.body); orders.push({ url, key: init.headers["X-API-Key"], b });
  const id = crypto.randomUUID();
  return new Response(JSON.stringify({ success: true, data: { orderUUID: id, checkoutUrl: "https://pay.paymegate.com/c/" + id, status: "UNPAID" } }), { status: 200 });
}) as unknown as typeof fetch;
const env = (o: any = {}) => ({ db: { from }, botToken: BOT, apiKey: "pk_live_test", webhookSecret: WH, admins: [5], fetchFn, tg: async (_m: string, b: any) => { sent.push(b); }, now: () => NOW, ...o });
function initData(id: number) {
  const p = new URLSearchParams(); p.set("auth_date", String(Math.floor(Date.now() / 1000))); p.set("user", JSON.stringify({ id }));
  const dcs = [...p.entries()].map(([k, v]) => `${k}=${v}`).sort().join("\n");
  p.set("hash", createHmac("sha256", createHmac("sha256", "WebAppData").update(BOT).digest()).update(dcs).digest("hex")); return p.toString();
}
const call = async (b: any, e = env()) => { const r = await handle(new Request("http://x", { method: "POST", body: JSON.stringify(b) }), e); return [r.status, await r.json()] as [number, any]; };
const hook = async (ev: any, o: { ts?: number; sig?: string; secret?: string } = {}) => {
  const raw = JSON.stringify(ev), ts = String(o.ts ?? Math.floor(NOW / 1000));
  const sig = o.sig ?? createHmac("sha256", o.secret ?? WH).update(`${ts}.${raw}`).digest("base64url");
  const r = await handle(new Request("http://x", { method: "POST", body: raw, headers: { "X-Paymegate-Signature": sig, "X-Paymegate-Timestamp": ts, "X-Paymegate-Event": "order.paid", "X-Paymegate-Event-Id": crypto.randomUUID() } }), env());
  return [r.status, await r.json()] as [number, any];
};
let fails = 0;
const ok = (c: boolean, m: string, extra?: unknown) => { if (c) console.log("ok", m); else { fails++; console.error("FAIL", m, extra ?? ""); } };

// checkout
ok((await call({ action: "checkout", plan: "week" }))[0] === 401, "no sign-in refused");
ok((await call({ action: "checkout", plan: "week", initData: initData(88) }))[1].error === "account_restricted", "banned refused");
ok((await call({ action: "checkout", plan: "year", initData: initData(77) }))[1].error === "bad_plan", "unknown plan refused");
ok((await call({ action: "checkout", plan: "week", initData: initData(77) }, env({ apiKey: "" })))[0] === 503, "no API key -> 503 not_configured");
let [st, out] = await call({ action: "checkout", plan: "week", initData: initData(77) });
ok(st === 200 && out.url.startsWith("https://pay.paymegate.com/"), "mini app checkout gives a url", out);
ok(orders[0].b.amount === "10.00" && orders[0].b.currency === "USD" && orders[0].key === "pk_live_test" && orders[0].b.customer.email === "a@b.co", "order: 10.00 USD, key, email", orders[0]);
const pay = T.payments[0];
ok(pay.method === "card" && pay.status === "pending" && pay.amount === 1000 && orders[0].b.externalId === pay.id, "pending payment saved, externalId = payment id");
const [, again] = await call({ action: "checkout", plan: "weekly", session: "a".repeat(64) });
ok(again.url === out.url && orders.length === 1 && T.payments.length === 1, "same plan within 30 min reuses the checkout (session sign-in)");
await call({ action: "checkout", plan: "day", session: "a".repeat(64) });
ok(orders.length === 2 && orders[1].b.amount === "3.00", "other plan -> new order 3.00");
providerFails = true; const pf = await call({ action: "checkout", plan: "month", initData: initData(77) }); providerFails = false;
ok(pf[0] === 502 && !T.payments.some((p) => p.plan_id === "monthly"), "provider error -> 502 and no leftover payment");

// webhook
const ev = (o: any = {}) => ({ id: crypto.randomUUID(), type: "order.paid", createdAt: new Date(NOW).toISOString(), orderUUID: "o-1", status: "PAID", amount: "10.00", currency: "USD", customerEmail: "a@b.co", externalId: pay.id, metadata: {}, paidAt: new Date(NOW).toISOString(), ...o });
ok((await hook(ev(), { sig: "x".repeat(43) }))[0] === 401, "forged signature refused");
ok((await hook(ev(), { secret: "other" }))[0] === 401, "wrong secret refused");
ok((await hook(ev(), { ts: Math.floor(NOW / 1000) - 600 }))[0] === 401, "10-minute-old event refused");
ok(T.subscriptions.length === 0, "nothing granted so far");
const low = await hook(ev({ amount: "3.00", orderUUID: "o-low" }));
ok(low[1].mismatch && T.subscriptions.length === 0 && pay.status === "pending" && sent.some((m) => m.chat_id === 5), "too little paid -> no Plus, admins told");
[st, out] = await hook(ev());
ok(st === 200 && out.until && pay.status === "approved" && pay.provider_charge_id === "paymegate:o-1", "paid -> approved", out);
const sub = T.subscriptions[0];
ok(sub && Math.round((new Date(sub.expires_at).getTime() - NOW) / 86400000) === 7, "7 days of Plus");
ok(T.notifications.length === 1 && sent.some((m) => m.chat_id === 77), "user told in app + Telegram");
ok((await hook(ev()))[1].duplicate && Math.round((new Date(T.subscriptions[0].expires_at).getTime() - NOW) / 86400000) === 7, "repeat delivery gives nothing more");
ok((await hook(ev({ externalId: "not-a-uuid", orderUUID: "o-x" })))[1].unmatched, "unknown order -> unmatched, admins told");
ok((await hook({ ...ev(), type: "payment.created" }))[1].ignored === "payment.created", "other events ignored");
ok((await call({ action: "info" }))[1].card === true && (await call({ action: "info" }, env({ webhookSecret: "" })))[1].card === false, "info: card only when both secrets set");
// status (admins only)
ok((await call({ action: "status", initData: initData(77) }))[0] === 403, "status: non-admin refused");
ok((await call({ action: "status", initData: initData(5) }, env({ db: { from: (t: string) => from(t) } })))[1].api_key === true, "status: admin sees which secrets are set");
ok(await verifySignature(WH, "1765713600", "{}", createHmac("sha256", WH).update("1765713600.{}").digest("base64url"), 1765713600_000), "signature helper (base64url, unpadded)");
// Telegram-only member (no email): Paymegate still gets a customer email (stand-in on our domain)
T.email_identities.length = 0;
await call({ action: "checkout", plan: "month", initData: initData(77) });
ok(orders.at(-1).b.customer.email === "member-11111111@users.tebesadating.com", "no email -> stand-in customer email", orders.at(-1).b.customer);
console.log(fails ? `${fails} FAILED` : "ALL OK"); if (fails) Deno.exit(1);
