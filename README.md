# Tebesa Last: website, admin panel and preview

The desktop website, the team admin panel and the clickable phone preview for the new Tebesa theme and design. Each is a single HTML file that runs in the browser with no build step.

> **Demo build.** Everything runs on built-in sample data. Supabase is not connected yet.

Related repos: `tebesa-last-app` (Android app) and `tebesa-last-bot` (bot, not added yet).

## Contents

| Path | What it is |
|---|---|
| `web/index.html` | Desktop website (generated from `web/template.html`) |
| `admin/index.html` | Admin panel: receipts, reports, verification, users, settings |
| `preview/index.html` | Clickable preview of the phone screens (generated from `preview/template.html`) |
| `tools/` | `gen_web.py`, `gen_preview.py` and the translation files `strings_*.py` |

## Edit text and regenerate

Edit `tools/strings_*.py` (or the `template.html` files), then run:

```
python tools/gen_preview.py
MODELS_KT=../tebesa-last-app/app/src/main/java/app/sway/data/Models.kt python tools/gen_web.py
```

`gen_web.py` reads the Telebirr number and Telegram handle from the app's `Models.kt`, so it needs the `tebesa-last-app` repo checked out next to this one.
The `strings_*.py` files are also in `tebesa-last-app`. Keep them in sync until they are moved to one shared place.

## Admin panel

`admin-panel/index.html` (and the same file at `admin/index.html`) is the new admin design, connected to the live server with the same admin access as the old tebesa-web panel:

- **Sign in** with your own Tebesa account: an email code (only for an email already linked to a Tebesa account; the panel never creates accounts) or Telegram with a 4-digit code. This gives a `tebesa-gateway` session, like the website and app.
- **Admin check on the server:** after sign-in the panel asks `rapid-processor` for `status`. Only accounts where the server says `is_admin` get in; anyone else sees "No admin access". The server checks the admin role again on every `admin_*` action, so changing the page does not give anyone admin rights.
- **What works:**
  - Overview.
  - Payments: Telebirr receipts, pending, approved or rejected, with approve or reject plus a reason. The amount is checked against the server's plan prices.
  - New users (`admin_new_users`).
  - Manual Plus by Telegram ID (`admin_grant` / `admin_revoke`).
- **Not on the server yet:** reports, verification, user management, settings and the audit log. They only exist in the sample-data demo: open the page with `?demo` at the end of the address to see that design.

Keep it that way when adding features: every new admin action must check the caller's session and admin role in the Edge Function, never trust a role or user id sent by the page, and keep the `service_role` key on the server only.
