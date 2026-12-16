# Supabase (project `wisemrodjophhzcnkmst`)

The deployed functions are the source of truth. Copies here are for reading and review.

| Function | What it does | Used by | Source here |
|---|---|---|---|
| `rapid-processor` (shown as "tebesa-app") | Main API: profiles, discover, likes, matches, Plus, Telebirr receipts, admin approve/reject, daily cron | bot, web app, Android (via gateway), OLD app | `functions/rapid-processor/index.ts` (v27) |
| `tebesa-chat` | Messages, inbox, block, report | all apps | dashboard only |
| `tebesa-photos` | Photo upload to Storage `photos` | all apps | dashboard only |
| `tebesa-gateway` | Login sessions for Android + web (Telegram 4-digit, email code), forwards calls | Android, web app | dashboard only |
| `tebesa-pay` | Telegram Stars webhook (pre-checkout + payment) | bot | dashboard only |
| `tebesa-mod` | Admin panel: reports, verification, users, settings, audit; public `verified` | admin panel, bot | `functions/tebesa-mod/` |
| `tebesa-location` | GPS distance (rounded to ~1 km) | bot, web app, Android | `functions/tebesa-location/` |
| `tebesa-card` | Card payments via Paymegate (one-time, USD, paid out as USDC to the owner's wallet): checkout + signed `order.paid` webhook + public `info` | bot, web app, Android | `functions/tebesa-card/` (+ `test-card.ts`) |
| `tebesa-polar` | Old Polar card function — not used any more (Polar refused dating apps); safe to delete | nothing | `functions/tebesa-polar/` |

Do not redeploy `rapid-processor`, `tebesa-chat` or `tebesa-photos` without testing the old app: it still uses them.

Security model: every table has RLS on and no policies, and anon/authenticated have no table grants, so only the functions (service role) read or write data.

Cron jobs: `tebesa-close-card-checkouts` (daily, closes unpaid card checkouts older than 2 days), `tebesa-gold-expiry` (06:00 UTC, needs Vault secret `cron_secret` = edge secret `CRON_SECRET`), `tebesa-clean-login-tokens` (15 min), `tebesa-clean-sessions` (daily), `tebesa-clean-email-orphans` (daily), `tebesa-end-suspensions` (hourly).

Audit 2026-12-14: see the Claude project doc `supabase-audit-2026-12-14.md`.

## tebesa-social (2026-12-16)
Unmatch for both people, super likes (1 a day free, 5 with Plus), read receipts and "online now" saved on the server.
`functions/tebesa-social` (verify_jwt off, own sign-in: Mini App initData or gateway session; tests: `test-social.ts`).
`functions/tebesa-chat` (v17) now hides unmatched chats, and shows "Seen" / online only when people allow it.
Tables: `migrations/20261216_social_super_likes_unmatches.sql`. rapid-processor is not changed.
