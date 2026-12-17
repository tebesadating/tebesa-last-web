/*
 * Join and log in, connected to the Tebesa server (Supabase).
 * Email + password, with a 6-digit email code to prove the email (same Supabase Auth accounts as the web app and Android app).
 *  Join:    email + new password -> 6-digit code -> code checked -> password saved -> Tebesa session.
 *  Log in:  email + password -> Tebesa session. Forgot it: email + new password -> code -> same as Join.
 *  The Supabase login only proves the email; tebesa-gateway ("email_login") turns it into a Tebesa session.
 *  The session is kept in this browser (30 days from last use) and the web app at /app/ opens already signed in.
 * "Continue with Telegram" opens the web app's Telegram login.
 */
export const CONNECTED = true;

const SB_URL = "https://wisemrodjophhzcnkmst.supabase.co";
const SB_KEY = "sb_publishable_lfGEMbXwTAxXBTATVFnFxA_SItmRBs2"; // public key, safe in the browser
const GATEWAY = SB_URL + "/functions/v1/tebesa-gateway";
/** Shared with the web app at /app/ (same website, same browser storage). */
const SESSION_KEY = "tebesa-session";
/** The web app, opened in the language the visitor is reading the website in. */
export const appLink = (lang: string, telegram = false) => `/app/?lang=${lang}${telegram ? "&with=telegram" : ""}`;

type Result = { ok: boolean; error?: string };

async function post(url: string, body: unknown, headers: Record<string, string> = {}) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", apikey: SB_KEY, ...headers }, body: JSON.stringify(body), signal: ctl.signal });
    let j: any = {};
    try { j = await r.json(); } catch { /* empty answer */ }
    return { ok: r.ok, status: r.status, j };
  } finally { clearTimeout(timer); }
}

const offline = "No connection. Check your internet and try again.";

export function hasSession() {
  try { return /^[a-f0-9]{64}$/.test(localStorage.getItem(SESSION_KEY) ?? ""); } catch { return false; }
}

/** Step 1: email a 6-digit code. New emails get a new account when they finish. */
export async function sendCode(email: string): Promise<Result> {
  try {
    const r = await post(SB_URL + "/auth/v1/otp", { email, create_user: true });
    if (r.ok) return { ok: true };
    if (r.status === 429) return { ok: false, error: "Please wait a minute before asking for a new code." };
    return { ok: false, error: "We couldn't send the code. Check the email address." };
  } catch { return { ok: false, error: offline }; }
}

export const MIN_PASSWORD = 6;   // same as Supabase Auth (owner, 17 Dec)

/** How often a password appears in known data leaks (HaveIBeenPwned, k-anonymity: only the first 5 characters of its
 *  SHA-1 leave the browser). 0 if not found or if the check can't be done, so a network problem never blocks joining. */
export async function pwnedCount(pw: string): Promise<number> {
  try {
    const h = [...new Uint8Array(await crypto.subtle.digest("SHA-1", new TextEncoder().encode(pw)))].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 5000);
    const r = await fetch("https://api.pwnedpasswords.com/range/" + h.slice(0, 5), { headers: { "Add-Padding": "true" }, signal: ctl.signal });
    clearTimeout(tm); if (!r.ok) return 0;
    const line = (await r.text()).split("\n").find((l) => l.startsWith(h.slice(5) + ":"));
    return line ? parseInt(line.split(":")[1], 10) || 0 : 0;
  } catch { return 0; }
}

/** Turns a Supabase login (access token) into a Tebesa session kept in this browser. */
async function openSession(token: string): Promise<Result> {
    const g = await post(GATEWAY, { action: "email_login", access_token: token, device: "web" });
    if (!(g.j && g.j.ok && typeof g.j.session === "string")) return { ok: false, error: "We couldn't sign you in. Please try again." };
    try { localStorage.setItem(SESSION_KEY, g.j.session); } catch { return { ok: false, error: "Your browser blocked sign-in. Allow site data and try again." }; }
    return { ok: true };
}

/** Step 2: check the code, save the new password (if given) and open a Tebesa session in this browser. */
export async function verifyCode(email: string, code: string, newPassword = ""): Promise<Result> {
  try {
    const v = await post(SB_URL + "/auth/v1/verify", { type: "email", email, token: code });
    const token = v.ok && typeof v.j.access_token === "string" ? v.j.access_token : "";
    if (!token) return { ok: false, error: "That code is wrong or has expired." };
    if (newPassword) {
      // Not fatal: the person still gets in, and can set it again with "Forgot password".
      try { await fetch(SB_URL + "/auth/v1/user", { method: "PUT", headers: { "Content-Type": "application/json", apikey: SB_KEY, Authorization: "Bearer " + token }, body: JSON.stringify({ password: newPassword }) }); } catch { /* ignore */ }
    }
    return await openSession(token);
  } catch { return { ok: false, error: offline }; }
}

/** Log in with email + password. */
export async function passwordLogin(email: string, password: string): Promise<Result> {
  try {
    const r = await post(SB_URL + "/auth/v1/token?grant_type=password", { email, password });
    if (r.status === 429) return { ok: false, error: "Too many tries. Wait a minute and try again." };
    const token = r.ok && typeof r.j.access_token === "string" ? r.j.access_token : "";
    if (!token) return { ok: false, error: "Wrong email or password. Forgot it? Tap “Forgot password”." };
    return await openSession(token);
  } catch { return { ok: false, error: offline }; }
}
