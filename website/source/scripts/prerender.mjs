/* Runs after "vite build". Writes one real HTML file per page, plus sitemap.xml, robots.txt, 404.html and redirects. */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const s = await import(pathToFileURL(join(root, "dist-ssr", "entry-server.js")).href);
const template = readFileSync(join(dist, "index.html"), "utf8");
const esc = (t) => t.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const write = (file, text) => { mkdirSync(dirname(join(dist, file)), { recursive: true }); writeFileSync(join(dist, file), text); };

// Load the two fonts every page needs straight away.
const fonts = readdirSync(join(dist, "assets")).filter((f) => /^(bricolage-grotesque|instrument-sans)-latin-wght-normal.*\.woff2$/.test(f));
const preload = fonts.map((f) => `<link rel="preload" href="/assets/${f}" as="font" type="font/woff2" crossorigin>`).join("\n    ");

const OG_ALT = "Tebesa: the Ethiopian dating app where Habesha hearts meet";
const OG_LOCALE = { en: "en_US", am: "am_ET", om: "om_ET", ti: "ti_ET", so: "so_SO", ar: "ar_AR" };
const alternates = (path) => [...s.LOCALES.map((l) => [l.code, l.code]), ["x-default", "en"]].map(([lang, code]) => [lang, s.urlFor(path, code)]);
let code = "en";
function head(path, m) {
  const url = s.urlFor(path), img = s.SITE + "/og-image.png", t = esc(s.tr(m.title)), d = esc(s.tr(m.description));
  return [
    `<title>${t}</title>`,
    `<meta name="description" content="${d}">`,
    `<meta name="robots" content="${m.noindex ? "noindex, follow" : "index, follow, max-image-preview:large"}">`,
    m === s.NOT_FOUND ? "" : `<link rel="canonical" href="${url}">`,
    ...(m.noindex ? [] : alternates(path).map(([lang, u]) => `<link rel="alternate" hreflang="${lang}" href="${u}">`)),
    `<meta property="og:type" content="website">`, `<meta property="og:site_name" content="Tebesa Dating">`, `<meta property="og:locale" content="${OG_LOCALE[code]}">`,
    `<meta property="og:title" content="${t}">`, `<meta property="og:description" content="${d}">`, `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${img}">`, `<meta property="og:image:width" content="1200">`, `<meta property="og:image:height" content="630">`, `<meta property="og:image:alt" content="${OG_ALT}">`,
    `<meta name="twitter:card" content="summary_large_image">`, `<meta name="twitter:title" content="${t}">`, `<meta name="twitter:description" content="${d}">`, `<meta name="twitter:image" content="${img}">`, `<meta name="twitter:image:alt" content="${OG_ALT}">`,
    preload,
    ...s.jsonLd(path).map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`),
  ].filter(Boolean).join("\n    ");
}
const page = (path, m) => template
  .replace('<html lang="en">', `<html lang="${code}"${s.LOCALES.find((l) => l.code === code).rtl ? ' dir="rtl"' : ""}>`)
  .replace(/<!--seo:start-->[\s\S]*<!--seo:end-->/, () => head(path, m))
  .replace('<div id="root"></div>', () => `<div id="root">${s.render(path === "/" ? "/" : path + "/").replaceAll(`href="${s.prefix() || "//"}"`, `href="${s.prefix()}/"`).replaceAll(`href="${s.prefix() || "//"}#`, `href="${s.prefix()}/#`)}</div>`);

const untranslated = {};
for (const l of s.LOCALES) {
  code = l.code; s.use(code); s.missing.clear();
  for (const [path, m] of Object.entries(s.META)) write(join(s.prefix().slice(1), path.slice(1), "index.html"), page(path, m));
  untranslated[code] = [...s.missing];
}
if (process.env.LIST_TEXT) writeFileSync(process.env.LIST_TEXT, JSON.stringify(untranslated));
code = "en"; s.use("en");
write("404.html", page("/404", s.NOT_FOUND));

for (const [from, to] of Object.entries(s.REDIRECTS)) {
  const url = s.urlFor(to), file = from.endsWith(".html") ? from.slice(1) : join(from.slice(1), "index.html");
  write(file, `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Moved</title><link rel="canonical" href="${url}"><meta http-equiv="refresh" content="0; url=${url.replace(s.SITE, "")}"></head><body><a href="${url.replace(s.SITE, "")}">This page has moved</a></body></html>\n`);
}

const pages = Object.entries(s.META).filter(([, m]) => !m.noindex).map(([p]) => p);
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${pages.flatMap((p) => s.LOCALES.map((l) => `  <url><loc>${s.urlFor(p, l.code)}</loc><lastmod>${s.UPDATED}</lastmod>${alternates(p).map(([lang, u]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${u}"/>`).join("")}</url>`)).join("\n")}\n</urlset>\n`);
// Join, log in, privacy and terms are kept out of Google with "noindex" inside the page. They must stay crawlable, or Google can't see that.
write("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${s.SITE}/sitemap.xml\n`);

rmSync(join(root, "dist-ssr"), { recursive: true, force: true });
console.log(`prerendered ${Object.keys(s.META).length} pages in ${s.LOCALES.length} languages, ${Object.keys(s.REDIRECTS).length} redirects, ${pages.length * s.LOCALES.length} in sitemap`);
