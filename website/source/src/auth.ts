/*
 * Join and log in, connected to the Tebesa server (Supabase).
 * The same email-code login as the Tebesa web app and Android app: there is no password.
 *  1. Supabase Auth emails a 6-digit code.
 *  2. The code is checked and turned into a Tebesa session by tebesa-gateway ("email_login").
 *  3. The session is kept in this browser and the web app at /app/ opens already signed in.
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

/** Step 2: check the code and open a Tebesa session in this browser. */
export async function verifyCode(email: string, code: string): Promise<Result> {
  try {
    const v = await post(SB_URL + "/auth/v1/verify", { type: "email", email, token: code });
    const token = v.ok && typeof v.j.access_token === "string" ? v.j.access_token : "";
    if (!token) return { ok: false, error: "That code is wrong or has expired." };
    const g = await post(GATEWAY, { action: "email_login", access_token: token, device: "web" });
    if (!(g.j && g.j.ok && typeof g.j.session === "string")) return { ok: false, error: "We couldn't sign you in. Please try again." };
    try { localStorage.setItem(SESSION_KEY, g.j.session); } catch { return { ok: false, error: "Your browser blocked sign-in. Allow site data and try again." }; }
    return { ok: true };
  } catch { return { ok: false, error: offline }; }
}
