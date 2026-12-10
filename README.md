# Tebesa Last: website, admin panel and preview

The desktop website, the team admin panel and the clickable phone preview for the new Tebesa theme and design. Each is a single HTML file that runs in the browser with no build step.

> **Live / demo.** `pc-view/index.html` now talks to Supabase (sign in with an email code or Telegram, same backend as the current Mini App). Add `?demo` to its address for the built-in sample data. Payments are not connected yet (it says so instead of pretending). `admin-panel/index.html` is live too (Telegram admin sign-in and the Users list); payments, reports, verification, settings and the audit log say "Not connected yet" because the server has no admin action for them or they are payments. The other pages are still demo builds.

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
