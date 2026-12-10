/*
 * Join and log in. NOT CONNECTED YET: nothing is sent or saved.
 * When Supabase is ready, set CONNECTED to true and call supabase.auth here
 * (signUp / signInWithPassword). "Continue with Telegram" opens the bot instead.
 */
export const CONNECTED = false;

export type AuthRequest = { mode: "join" | "login"; email: string; password: string };

export async function authenticate(_req: AuthRequest): Promise<{ ok: boolean; error?: string }> {
  return { ok: true };
}
