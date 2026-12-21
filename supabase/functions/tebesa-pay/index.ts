// tebesa-pay: Telegram bot webhook for Stars payments.
// Deploy WITHOUT JWT verification (Telegram can't send a Supabase token):
//   supabase functions deploy tebesa-pay --no-verify-jwt
// Secrets: BOT_TOKEN, WEBHOOK_SECRET (any random string, same one used in setWebhook)
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const BOT_TOKEN = Deno.env.get("BOT_TOKEN") ?? "";
const WEBHOOK_SECRET = Deno.env.get("WEBHOOK_SECRET") ?? "";
const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

async function tg(method: string, body: unknown) {
  const r = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return await r.json();
}

// Same logic as grantGold() in rapid-processor.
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

async function notifyUser(userId: string, text: string) {
  await db.from("notifications").insert({ user_id: userId, type: "gold", body: text, read: false });
  const { data: u } = await db.from("users").select("telegram_id").eq("id", userId).maybeSingle();
  if (u?.telegram_id) await tg("sendMessage", { chat_id: u.telegram_id, text }).catch(() => {});
}

// Must answer within 10 seconds or Telegram cancels the payment.
async function handlePreCheckout(q: any) {
  const fail = (msg: string) =>
    tg("answerPreCheckoutQuery", { pre_checkout_query_id: q.id, ok: false, error_message: msg });

  if (q.currency !== "XTR") return fail("Unsupported currency.");
  const { data: pay } = await db.from("payments")
    .select("id,user_id,amount,status,method")
    .eq("id", q.invoice_payload).maybeSingle();
  if (!pay || pay.method !== "stars" || pay.status !== "pending") return fail("This payment is no longer valid. Please try again.");
  if (Number(pay.amount) !== Number(q.total_amount)) return fail("Price changed. Please try again.");

  const { data: u } = await db.from("users").select("telegram_id").eq("id", pay.user_id).maybeSingle();
  if (!u || String(u.telegram_id) !== String(q.from?.id)) return fail("Payment does not match your account.");

  await tg("answerPreCheckoutQuery", { pre_checkout_query_id: q.id, ok: true });
}

async function handleSuccess(msg: any) {
  const sp = msg.successful_payment;
  if (!sp || sp.currency !== "XTR") return;

  // Atomic: only the first delivery flips pending -> approved, so retries can't double-grant.
  const { data: pay } = await db.from("payments")
    .update({
      status: "approved",
      reviewed_at: new Date().toISOString(),
      note: "tg_charge:" + sp.telegram_payment_charge_id,
    })
    .eq("id", sp.invoice_payload).eq("status", "pending").eq("method", "stars")
    .select("id,user_id,plan_id").maybeSingle();
  if (!pay) return; // already processed or unknown

  const { data: pl } = await db.from("plans").select("days").eq("id", pay.plan_id).maybeSingle();
  if (!pl) {
    console.error("plan missing for payment", pay.id);
    await db.from("payments").update({ status: "pending" }).eq("id", pay.id);
    throw new Error("bad_plan");
  }
  try {
    const until = await grantGold(pay.user_id, pl.days);
    await notifyUser(pay.user_id, `🌟 Tebesa Plus is active until ${until.slice(0, 10)}. Enjoy!`);
  } catch (e) {
    console.error("grant failed", e);
    // Put back to pending so Telegram's retry can try again.
    await db.from("payments").update({ status: "pending" }).eq("id", pay.id);
    throw e;
  }
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");
  if (!WEBHOOK_SECRET || req.headers.get("x-telegram-bot-api-secret-token") !== WEBHOOK_SECRET) {
    return new Response("forbidden", { status: 403 });
  }
  let update: any;
  try { update = await req.json(); } catch { return new Response("bad", { status: 400 }); }

  try {
    if (update.pre_checkout_query) await handlePreCheckout(update.pre_checkout_query);
    else if (update.message?.successful_payment) await handleSuccess(update.message);
  } catch (e) {
    console.error("webhook error", e);
    return new Response("error", { status: 500 }); // Telegram will retry
  }
  return new Response("ok");
});
