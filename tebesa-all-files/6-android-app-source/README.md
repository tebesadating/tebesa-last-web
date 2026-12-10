# Sway

An Android dating app built with Kotlin and Jetpack Compose, with a desktop website and an admin panel in the same design.

> Demo build: everything runs on built-in sample data. The backend (Supabase) is not connected yet.

## What's inside

| Folder | What it is |
|---|---|
| `app/` | The Android app (Kotlin, Jetpack Compose, Material 3) |
| `web/` | Desktop website version (`web/index.html`, open in a browser) |
| `admin/` | Admin panel for the team: receipts, reports, verification, users, settings (`admin/index.html`) |
| `preview/` | Clickable browser preview of the phone screens (`preview/index.html`) |
| `tools/` | Language files (`strings_*.py`) and the scripts that generate the app/preview/web text |

## Features

- 6 languages: English, Amharic, Arabic (right-to-left), Tigrinya, Afaan Oromoo, Somali
- Sign up / sign in with email or Telegram
- Profile setup: relationship goal, religion, country (Ethiopia first) and Ethiopian region, photos, bio, interests, live preview
- Home, Discover (swipe cards with match %), Likes, Chats, Profile
- Chat: emoji panel, block, delete chat, report, messaging before a match (Tebesa Plus)
- Settings: privacy and Ghost Mode, blocked people, discovery filters (region, religion), log out, delete account
- Tebesa Plus (100 / 500 / 1500 Birr) with one-page Telebirr payment and receipt upload
- Light and dark mode

## Build the Android app

Requirements: Android Studio (or JDK 17) and the Android SDK.

1. Open the project folder in Android Studio, or create `local.properties` with your SDK path:
   ```
   sdk.dir=C:/Users/<you>/AppData/Local/Android/Sdk
   ```
2. Build a debug APK:
   ```
   ./gradlew assembleDebug
   ```
   The APK is written to `app/build/outputs/apk/debug/app-debug.apk`.

## Edit the text / translations

All user-visible text lives in `tools/strings_en.py` and the other `tools/strings_*.py` files. After editing, regenerate:

```
python tools/gen_strings.py    # Android string resources
python tools/gen_preview.py    # preview/index.html
python tools/gen_web.py        # web/index.html
```

Translations other than English were machine-drafted and should be reviewed by native speakers.

## Configuration

Payment details (Telebirr number, Telegram support handle) are in `PaymentConfig` in `app/src/main/java/app/sway/data/Models.kt`.
All data access goes through `SwayRepository` (`app/src/main/java/app/sway/data/SwayRepository.kt`), so a Supabase implementation can replace `DemoRepository` without changing the screens.
