import { handle, roundCoord } from "./fn.ts";
import { createHmac, createHash } from "node:crypto";
const BOT = "123:abc";
const users: any = { 77: { id: "u77", telegram_id: 77, status: null, lat: null, lng: null }, 88: { id: "u88", telegram_id: 88, status: "banned" } };
const sessions: any = { [createHash("sha256").update("a".repeat(64)).digest("hex")]: { telegram_id: 77, expires_at: new Date(Date.now() + 1e6).toISOString(), revoked_at: null },
  [createHash("sha256").update("b".repeat(64)).digest("hex")]: { telegram_id: 77, expires_at: new Date(Date.now() + 1e6).toISOString(), revoked_at: "x" } };
const db = { from(t: string) { const q: any = { f: {} as any, upd: null as any,
  select() { return q; }, update(r: any) { q.upd = r; return q; },
  eq(k: string, v: any) { q.f[k] = v; if (q.upd) { const u = Object.values(users).find((x: any) => x.id === v) as any; Object.assign(u, q.upd); return Promise.resolve({ error: null }); } return q; },
  maybeSingle() { if (t === "app_sessions") return Promise.resolve({ data: sessions[q.f.token_hash] ?? null });
    return Promise.resolve({ data: users[q.f.telegram_id] ?? null }); } }; return q; } };
function initData(id: number, ageSec = 0) {
  const p = new URLSearchParams(); p.set("auth_date", String(Math.floor(Date.now() / 1000) - ageSec)); p.set("user", JSON.stringify({ id }));
  const dcs = [...p.entries()].map(([k, v]) => `${k}=${v}`).sort().join("\n");
  const secret = createHmac("sha256", "WebAppData").update(BOT).digest();
  p.set("hash", createHmac("sha256", secret).update(dcs).digest("hex")); return p.toString();
}
const call = async (b: any) => { const r = await handle(new Request("http://x", { method: "POST", body: JSON.stringify(b) }), { db, botToken: BOT }); return [r.status, await r.json()]; };
const eq = (a: any, b: any, m: string) => { if (JSON.stringify(a) !== JSON.stringify(b)) { console.error("FAIL", m, a, b); process.exit(1); } else console.log("ok", m); };
eq(await call({ action: "set", lat: 9.0123, lng: 38.7456, initData: initData(77) }), [200, { ok: true, lat: 9.01, lng: 38.75 }], "mini app set rounds to 2 decimals");
eq([users[77].lat, users[77].lng], [9.01, 38.75], "stored rounded");
eq((await call({ action: "set", lat: 9, lng: 38, initData: initData(77).replace(/hash=../, "hash=00") }))[0], 401, "bad signature refused");
eq((await call({ action: "set", lat: 9, lng: 38, initData: initData(77, 90000) }))[0], 401, "old initData refused");
eq((await call({ action: "set", lat: 8.5, lng: 39.27, session: "a".repeat(64) }))[1], { ok: true, lat: 8.5, lng: 39.27 }, "gateway session works");
eq((await call({ action: "set", lat: 8.5, lng: 39, session: "b".repeat(64) }))[0], 401, "revoked session refused");
eq((await call({ action: "set", lat: 95, lng: 39, session: "a".repeat(64) }))[1], { error: "bad_location" }, "bad latitude refused");
eq((await call({ action: "set", lat: 0, lng: 0, session: "a".repeat(64) }))[1], { error: "bad_location" }, "0,0 refused");
eq((await call({ action: "set", lat: 9, lng: 38, initData: initData(88) }))[1], { error: "account_restricted" }, "banned refused");
eq((await call({ action: "set", lat: 9, lng: 38, initData: initData(99) }))[1], { error: "no_profile" }, "no profile");
eq(await call({ action: "clear", session: "a".repeat(64) }), [200, { ok: true }], "clear");
eq([users[77].lat, users[77].lng], [null, null], "cleared");
let last; for (let i = 0; i < 12; i++) last = await call({ action: "set", lat: 9, lng: 38, session: "a".repeat(64) });
eq(last![0], 429, "rate limit after 12 changes an hour");
eq(roundCoord(-0.005), -0, "rounding edge");
console.log("ALL OK");
