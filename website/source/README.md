# Tebesa website

React, Vite, TypeScript and Tailwind CSS.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:5190

## Build for hosting

```bash
npm run build
```

Upload the `dist` folder. Set the host to serve `index.html` for every address, so pages like /safety open directly.

## Edit

- Prices, payment links, Telegram and questions: `src/data.ts`
- Home page: `src/pages/Home.tsx`
- Other pages: `src/pages/Inner.tsx`
- Colors and fonts: `src/index.css`
- Profile pictures are drawings (`Portrait` in `src/components/ui.tsx`). Replace them with your own photos.
