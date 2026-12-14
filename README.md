# Tebesa Dating — web (web app, admin panel, website source, server functions)

Served by GitHub Pages from branch **`supabase-wiring`** (every push goes live).

| Path | What it is | Live at |
|---|---|---|
| `pc-view/index.html` | The web app (desktop + phone browser). Sign in with Telegram or an email code. `?demo` = sample data. | copied to tebesadating.com/app/ (see below) |
| `admin-panel/index.html` | Admin panel: payments, reports, verification, users, prices, audit log. Opens from the bot's Admin button (Telegram sign-in). | https://tebesadating.github.io/tebesa-last-web/admin-panel/ |
| `website/source/` | Source of tebesadating.com (Vite + React, prerendered, 6 languages) | built into `tebesadating/tebesa-site` |
| `supabase/` | Copies of the server functions + SQL, see `supabase/README.md` | Supabase |

Related repos: `tebesa-last-bot` (Telegram Mini App), `tebesa-last-app` (Android), `tebesa-site` (the live website files).

## Website: build and publish
```
cd website/source
npm install
npm run build            # output in dist/
LIST_TEXT=missing.txt npm run build   # also lists text not yet translated
```
Copy `dist/` into the `tebesa-site` repo and push. Keep these files in `tebesa-site` (they are not in dist): `CNAME`, `.nojekyll`, `llms.txt`, `mark.svg`, `style.css`, `tools/`, `store/`, `download/tebesa-dating.apk`.
`public/yandex_2e5020b1e3659194.html` (Yandex ownership) and `public/eeb31eea8978bbdc91eac0f62bca79e1.txt` (IndexNow key) must stay.
The APK is not kept in git: put the newest `tebesa-dating.apk` (from the tebesa-last-app release) in `public/download/` before building.

## Web app copy on the website
`website/source/public/app/index.html` = `pc-view/index.html` plus `<meta name="robots" content="noindex">`. After changing pc-view, copy it there too (and into `tebesa-site/app/`).

## Settings in the pages
- Card payments: `CARD_PAYMENTS` in `pc-view/index.html` and `website/source/src/data.ts` (off; Polar does not accept dating apps).
- Server: project `wisemrodjophhzcnkmst`, publishable key in the pages (safe to be public).
