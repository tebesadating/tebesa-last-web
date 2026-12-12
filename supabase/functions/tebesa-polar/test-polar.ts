// Run: node --experimental-strip-types test-polar.ts   (no network, fake database)
import { handle, verifySignature, planOf } from "./index.ts";
import { createHmac, createHash } from "node:crypto";

let fails = 0; const ok = (c: any, m: string) => { if (!c) { fails++; console.log("FAIL", m); } else console.log("ok  ", m); };

// ---- tiny fake of the supabase-js calls this function uses ----
function fakeDb(t: Record<string, any[]>) {
  const q = (table: string) => {
    let rows = () => t[table] ??= [];
    const filt: [string, any][] = []; let op = "select", payload: any = null, lim = 0;
    const match = (r: any) => filt.every(([k, v]) => r[k] === v);
    const api: any = {
      select() { return api; }, eq(k: string, v: any) { filt.push([k, v]); return api; }, limit(n: number) { lim = n; return api; },
      insert(p: any) { op = "insert"; payload = p; return api; }, update(p: any) { op = "update"; payload = p; return api; },
      upsert(p: any) { op = "upsert"; payload = p; return api; }, delete() { op = "delete"; return api; },
      async maybeSingle() { return api.run(true); }, async single() { return api.run(true); },
      then(res: any, rej: any) { return api.run(false).then(res, rej); },
      async run(one: boolean) {
        if (op === "insert") {
          if (table === "payments" && payload.provider_charge_id && rows().some((r) => r.provider_charge_id === payload.provider_charge_id))
            return { data: null, error: { code: "23505", message: "dup" } };
          const r = { id: "pay" + (rows().length + 1), ...payload }; rows().push(r); return { data: r, error: null };
        }
        if (op === "upsert") { const i = rows().findIndex((r) => r.user_id === payload.user_id); if (i >= 0) rows()[i] = { ...rows()[i], ...payload }; else rows().push({ ...payload }); return { data: null, error: null }; }
        if (op === "update") { const hit = rows().filter(match); hit.forEach((r) => Object.assign(r, payload)); return { data: one ? hit[0] ?? null : hit, error: null }; }
        if (op === "delete") { t[table] = rows().filter((r) => !match(r)); return { data: null, error: null }; }
        let hit = rows().filter(match); if (lim) hit = hit.slice(0, lim);
        return { data: one ? hit[0] ?? null : hit, error: null };
      },
    };
    return api;
  };
  return { from: q };
}
const SECRET = "whsec_" + Buffer.from("super-secret-key-bytes-123456").toString("base64");
const NOW = Date.parse("2026-12-12T16:00:00Z");
const U1 = "11111111-2222-3333-4444-555555555555", U2 = "66666666-7777-8888-9999-000000000000";
const sign = (id: string, ts: number, body: string, secret = SECRET) =>
  "v1," + createHmac("sha256", Buffer.from(secret.replace(/^whsec_/, ""), "base64")).update(`${id}.${ts}.${body}`).digest("base64");
const legacy = (id: string, ts: number, body: string) => "v1," + createHmac("sha256", Buffer.from(SECRET, "utf8")).update(`${id}.${ts}.${body}`).digest("base64");
const hook = (ev: any, opt: { id?: string; ts?: number; sig?: string; legacy?: boolean } = {}) => {
  const body = JSON.stringify(ev), id = opt.id ?? "msg_" + Math.random().toString(36).slice(2), ts = opt.ts ?? Math.floor(NOW / 1000);
  return new Request("https://x/functions/v1/tebesa-polar", { method: "POST", body,
    headers: { "webhook-id": id, "webhook-timestamp": String(ts), "webhook-signature": opt.sig ?? (opt.legacy ? legacy(id, ts, body) : sign(id, ts, body)) } });
};
const order = (o: any) => ({ type: "order.paid", data: { id: "ord_1", status: "paid", total_amount: 300, currency: "usd", billing_reason: "purchase",
  metadata: { reference_id: "tb_" + U1 }, product: { id: "prod_day", recurring_interval: null }, customer: { email: "hana@example.com" }, ...o } });

const tables: Record<string, any[]> = {
  plans: [{ id: "daily", days: 1 }, { id: "weekly", days: 7 }, { id: "monthly", days: 30 }],
  users: [{ id: U1, telegram_id: 123, name: "Hana", status: "active" }, { id: U2, telegram_id: 5000000000000001, name: "Abel", status: "active" }],
  payments: [], subscriptions: [], notifications: [],
  app_sessions: [{ token_hash: createHash("sha256").update("c".repeat(64)).digest("hex"), telegram_id: 5000000000000001, expires_at: "2027-01-01T00:00:00Z", revoked_at: null }],
  email_identities: [{ telegram_id: 5000000000000001, email: "abel@example.com" }],
};
const sent: any[] = [];
const env = { db: fakeDb(tables), botToken: "", webhookSecret: SECRET, admins: [999], tg: async (_m: string, b: any) => { sent.push(b); }, now: () => NOW };
const call = async (r: Request) => { const res = await handle(r, env); return { s: res.status, j: await res.json() }; };
const subOf = (u: string) => tables.subscriptions.find((s) => s.user_id === u);

// signatures
ok(await verifySignature(SECRET, "a", String(NOW / 1000), "{}", sign("a", NOW / 1000, "{}"), NOW), "standard webhooks signature accepted");
ok(await verifySignature(SECRET, "a", String(NOW / 1000), "{}", legacy("a", NOW / 1000, "{}"), NOW), "Polar's older signature scheme accepted");
ok(!(await verifySignature(SECRET, "a", String(NOW / 1000), "{}", sign("a", NOW / 1000, "{x}"), NOW)), "signature of another body rejected");
ok(planOf({ product: { recurring_interval: "month" } }) === "monthly" && planOf({ product: { recurring_interval: "week" } }) === "weekly"
  && planOf({ product: { recurring_interval: null } }) === "daily" && planOf({ product: { recurring_interval: "year" } }) === null, "plan comes from the product bought");

// forged / stale webhooks
let r = await call(hook(order({}), { sig: sign("x", NOW / 1000, "{}", "whsec_" + Buffer.from("wrong").toString("base64")) }));
ok(r.s === 401 && !subOf(U1), "wrong secret -> 401, no Plus");
r = await call(hook(order({}), { ts: Math.floor(NOW / 1000) - 600 }));
ok(r.s === 401 && !subOf(U1), "10-minute-old webhook -> 401, no Plus");

// one-time day pass
r = await call(hook(order({})));
ok(r.s === 200 && subOf(U1)?.expires_at === "2026-12-13T16:00:00.000Z", "paid day pass -> Plus for 1 day");
ok(tables.payments.length === 1 && tables.payments[0].method === "polar" && tables.payments[0].currency === "USD" && tables.payments[0].amount === 300, "payment recorded as polar / USD / 300 cents");
ok(tables.notifications.length === 1 && sent.some((m) => m.chat_id === 123), "user notified in the app and on Telegram");
r = await call(hook(order({})));
ok(r.j.duplicate && subOf(U1)?.expires_at === "2026-12-13T16:00:00.000Z" && tables.payments.length === 1, "same order delivered again -> no extra days");

// someone puts plan=monthly in a link but buys the day product: still 1 day
r = await call(hook(order({ id: "ord_2", metadata: { reference_id: "tb_" + U1, plan: "monthly" } }), { legacy: true }));
ok(subOf(U1)?.expires_at === "2026-12-14T16:00:00.000Z", "days come from the product, not the link (+1 day, older signature scheme)");

// monthly subscription for an email account, then a renewal without metadata
r = await call(hook(order({ id: "ord_3", billing_reason: "subscription_create", subscription_id: "sub_9", total_amount: 2480,
  metadata: { reference_id: "tb_" + U2 }, product: { id: "prod_month", recurring_interval: "month" } })));
ok(subOf(U2)?.expires_at === "2027-01-11T16:00:00.000Z", "monthly subscription -> 30 days");
ok(!sent.some((m) => m.chat_id === 5000000000000001), "no Telegram message to an email-only account");
r = await call(hook(order({ id: "ord_4", billing_reason: "subscription_cycle", subscription_id: "sub_9", total_amount: 2480, metadata: {},
  product: { id: "prod_month", recurring_interval: "month" } })));
ok(subOf(U2)?.expires_at === "2027-02-10T16:00:00.000Z", "renewal without metadata -> matched by subscription, +30 days");

// unknown account
const before = tables.payments.length; sent.length = 0;
r = await call(hook(order({ id: "ord_5", metadata: {} })));
ok(r.s === 200 && r.j.unmatched && tables.payments.length === before && sent.some((m) => m.chat_id === 999 && /not matched/.test(m.text)), "unmatched payment -> admins told, nothing guessed");
r = await call(hook(order({ id: "ord_7", metadata: {}, customer: { email: "ABEL@example.com" } })));
ok(r.s === 200 && !r.j.unmatched && tables.payments.some((p) => p.provider_charge_id === "polar:ord_7" && p.user_id === U2), "no reference -> matched by the Tebesa sign-in email");
r = await call(hook(order({ id: "ord_6", product: { recurring_interval: "year" } })));
ok(r.j.unmatched, "unknown product (yearly) -> admins told, nothing given");

// refund
sent.length = 0;
r = await call(hook({ type: "order.refunded", data: { id: "ord_1" } }));
ok(tables.payments.find((p) => p.provider_charge_id === "polar:ord_1")?.status === "refunded" && sent.some((m) => m.chat_id === 999 && /refunded/.test(m.text)), "refund -> payment marked refunded, admins told");
r = await call(hook({ type: "customer.updated", data: {} }));
ok(r.s === 200 && r.j.ignored === "customer.updated", "other events acknowledged and ignored");

// apps: personal checkout link
const app = (b: any) => call(new Request("https://x", { method: "POST", body: JSON.stringify(b) }));
r = await app({ action: "checkout", plan: "month", session: "c".repeat(64) });
ok(r.s === 200 && r.j.url.startsWith("https://buy.polar.sh/polar_cl_OJbCPA7") && r.j.url.includes("reference_id=tb_" + U2) && r.j.url.includes("customer_email=abel%40example.com"), "checkout link carries the account reference and prefilled email");
r = await app({ action: "checkout", plan: "month", session: "d".repeat(64) });
ok(r.s === 401, "checkout without a valid session -> 401");
r = await app({ action: "checkout", plan: "year", session: "c".repeat(64) });
ok(r.s === 400, "unknown plan -> 400");
r = await app({ action: "checkout", plan: "week", initData: "user=%7B%22id%22%3A123%7D&auth_date=1&hash=bad" });
ok(r.s === 401, "bad Telegram data -> 401");

const env2 = { ...env, webhookSecret: "" };
const r2 = await handle(new Request("https://x", { method: "POST", body: JSON.stringify({ action: "checkout", plan: "week", session: "c".repeat(64) }) }), env2);
ok(r2.status === 503, "no webhook secret yet -> no personal links (apps keep using receipts)");
console.log(fails ? `${fails} FAILED` : "ALL OK");
process.exit(fails ? 1 : 0);
