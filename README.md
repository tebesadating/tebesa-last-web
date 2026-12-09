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
