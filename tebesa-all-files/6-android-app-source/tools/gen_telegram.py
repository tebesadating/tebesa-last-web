"""Build the two files to share, from the generated preview and web pages:
  deliver/telegram-bot/index.html   the phone app, full screen, as a Telegram Mini App
  deliver/desktop-app/index.html    the desktop app
Run:  python tools/gen_preview.py; python tools/gen_web.py; python tools/gen_telegram.py"""
import pathlib, re
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT.parent / "deliver"
read = lambda p: (ROOT / p).read_text(encoding="utf-8")
brand = lambda s: re.sub(r"\bSway\b", "Tebesa", s).replace(">sway<", ">tebesa<")

def swap(s, a, b):
    assert a in s, "not found: " + a[:80]
    return s.replace(a, b)

s = read("preview/index.html")
s = swap(s, "<title>Sway · sign-up preview</title>", "<title>Tebesa</title>\n<script src=\"https://telegram.org/js/telegram-web-app.js\"></script>")
s = swap(s, 'content="width=device-width, initial-scale=1"', 'content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover"')
s = swap(s, "</style>", """
  /* ---- Telegram: the app fills the whole screen ---- */
  html, body { height:100%; overflow:hidden; overscroll-behavior:none; }
  body { display:block; padding:0; background:#FAF8FF; }
  body > .toolbar, body > .note, .phone > .status { display:none !important; }
  .phone { width:100%; max-width:560px; height:var(--tg-viewport-height, 100dvh); margin:0 auto; border:0; border-radius:0; box-shadow:none;
           padding-top:calc(var(--tg-safe-area-inset-top, 0px) + var(--tg-content-safe-area-inset-top, 0px)); padding-bottom:var(--tg-safe-area-inset-bottom, env(safe-area-inset-bottom)); }
  .phone button, .phone [data-chat], .phone [data-go] { -webkit-tap-highlight-color:transparent; touch-action:manipulation; }
  @media (max-width:350px) { .content { padding-inline:20px; } }
</style>""")
s = re.sub(r'\s*<div class="hint"[^>]*>(?:Preview tip:|Preview: tap|Notifications, Developer).*?</div>', "", s)
s = s.replace("Turn Plus off (preview)", "Turn Plus off")
s = swap(s, 'on("#langRow", () => { langSel.focus(); langSel.scrollIntoView({ block:"center" }); });', 'on("#langRow", () => openLanguages());')
s = swap(s, 'window.open(POLAR[X.plan || "week"], "_blank", "noopener")', 'openOutside(POLAR[X.plan || "week"])')
i = s.rindex("render();\n</script>")
s = s[:i] + """
/* ---- Telegram Mini App ---- */
const TG = window.Telegram && Telegram.WebApp && Telegram.WebApp.initData ? Telegram.WebApp : null;
const USER = (TG && TG.initDataUnsafe && TG.initDataUnsafe.user) || {};
const SAVE = "tebesa-" + (USER.id || "guest");
const inTG = (version, fn) => { if (TG && TG.isVersionAtLeast(version)) try { fn(TG); } catch (e) {} };
function openOutside(url) { if (TG) TG.openLink(url); else window.open(url, "_blank", "noopener"); }
function closeOverlay() { document.getElementById("overlay").innerHTML = ""; }

let langChosen = false;
function openLanguages() {
  const ov = document.getElementById("overlay");
  ov.innerHTML = `<div class="scrim"><div class="sheet" style="height:auto;max-height:90%;padding-bottom:20px" role="dialog" aria-label="Language"><div class="handle"></div><h2 style="margin-bottom:12px">${esc(t("language"))}</h2>
    <div class="list">${LANGS.map(([c, n]) => `<div class="item ${c === lang ? "sel" : ""}" role="button" tabindex="0" data-lang="${c}"><span class="nm">${n}</span>${c === lang ? `<span style="color:var(--primary)">${icon.check}</span>` : ""}</div>`).join("")}</div></div></div>`;
  ov.firstChild.addEventListener("click", e => { const b = e.target.closest("[data-lang]"); if (b) { lang = b.dataset.lang; langChosen = true; } else if (e.target !== ov.firstChild || !langChosen) return; closeOverlay(); render(); });
}

// What Back does right now (Telegram's own back arrow uses the same steps). null = nothing to go back to.
function backStep() {
  const ov = document.getElementById("overlay");
  if (ov.innerHTML && langChosen) return closeOverlay;
  if (S.pages.length) return S.pages.at(-1) === "deleted" ? null : pop;
  if (S.finished) return S.tab !== "home" ? () => { S.tab = "home"; render(); } : null;
  return S.step > 0 ? () => document.getElementById("back").click() : null;
}
const draw = render;
render = function () {
  const theme = S.set.theme;
  dark = theme === "theme_dark" || (theme === "theme_system" && !!TG && TG.colorScheme === "dark");
  draw();
  document.body.style.background = dark ? "#0F0E1A" : "#FAF8FF";
  document.getElementById("back").style.visibility = S.step > 0 ? "" : "hidden";
  inTG("6.1", w => { w.setHeaderColor(dark ? "#0F0E1A" : "#FAF8FF"); w.setBackgroundColor(dark ? "#0F0E1A" : "#FAF8FF"); });
  inTG("6.1", w => backStep() ? w.BackButton.show() : w.BackButton.hide());
  save();
};
function save() { try { localStorage.setItem(SAVE, JSON.stringify({ lang, langChosen, S: { ...S, set: { ...S.set, receipt: null, pending: false } } })); } catch (e) {} }
try {
  const old = JSON.parse(localStorage.getItem(SAVE));
  if (old) { const f = fresh(); S = { ...f, ...old.S, set: { ...f.set, ...old.S.set }, chat: { ...f.chat, ...old.S.chat } }; lang = old.lang; langChosen = old.langChosen; }
} catch (e) {}
if (!langChosen && STRINGS[(USER.language_code || "").slice(0, 2)]) lang = USER.language_code.slice(0, 2);
if (!S.name && USER.first_name) S.name = USER.first_name.slice(0, 24);
if (TG) {
  TG.ready(); TG.expand();
  inTG("7.7", w => w.disableVerticalSwipes());
  inTG("6.1", w => w.BackButton.onClick(() => { const b = backStep(); if (b) { b(); if (!backStep()) w.BackButton.hide(); } }));
  TG.onEvent("themeChanged", () => render());
}
addEventListener("pagehide", save);
document.addEventListener("visibilitychange", () => { if (document.hidden) save(); });
addEventListener("resize", () => requestAnimationFrame(paintCanvases));
render();
if (!langChosen) openLanguages();
</script>""" + s[i + len("render();\n</script>"):]

for name, html in (("telegram-bot", s), ("desktop-app", read("web/index.html"))):
    d = OUT / name; d.mkdir(parents=True, exist_ok=True)
    (d / "index.html").write_bytes(brand(html).encode("utf-8"))
    print(name, (d / "index.html").stat().st_size)
