# Mellow — demo dating website

An original, standalone marketing website for a fictional dating app called **Mellow**.
It has four pages: **Home**, **About**, **Safety** and **Help / FAQ**. It has no backend: forms and download buttons only show a "demo" message.

Built with React 19, Vite, TypeScript, Tailwind CSS v4 and React Router.

## Run it

Needs Node.js 20 or newer.

```bash
npm install
npm run dev        # http://localhost:5180
```

Production build:

```bash
npm run build      # type-checks, then writes dist/
npm run preview    # serves dist/ on http://localhost:5181
```

When you host `dist/` on a server, send unknown paths to `index.html` so `/about`, `/safety` and `/help` work on reload.

## What's where

```
public/assets/images   background shapes (SVG)
public/assets/icons    logo / favicon
public/assets/fonts    font notes (fonts come from @fontsource, OFL licence)
src/components         Header, Footer, Button, Portrait, Reveal, Accordion, Toaster…
src/sections/home      the home page sections
src/pages              Home, About, Safety, Help, NotFound
src/styles/index.css   colours, fonts and animations (Tailwind @theme)
```

## Design

- Colours: coral `#F2665A`, plum `#2A1838`, cream `#FFF6EE`, peach `#FFD9C2`, sun `#FFC66E`, sage `#9CC5A1`, lilac `#C9B6E4`.
- Fonts: Fraunces (headings) and Plus Jakarta Sans (text).
- All people pictures are drawn in code (`src/components/Portrait.tsx`) — no photos.
- Motion: scroll fade-ins, floating cards, a scrolling word strip, hover lifts and a sliding mobile menu. Motion is switched off for people who ask their system to reduce motion.

Stories, email addresses and contact details on the site are made up for the demo.
