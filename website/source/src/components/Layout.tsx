import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import LangMenu from "./LangMenu";
import Social from "./Social";
import { EMAIL, TELEGRAM, TELEGRAM_NAME } from "../data";
import { metaFor, NOT_FOUND, urlFor } from "../seo";
import { tr } from "../i18n";
import { Mark, Tibeb } from "./ui";

const MAIN = [["/how-it-works/", "How it works"], ["/plus/", "Tebesa Plus"], ["/safety-and-privacy/", "Safety"]];
const MORE = [["/about-us/", "About us"], ["/ethiopian-dating/", "Dating guide"], ["/help/", "Help"], ["/privacy/", "Privacy"], ["/terms/", "Terms"]];

function Header() {
  const [menu, setMenu] = useState(false);
  const [drop, setDrop] = useState(false);
  const { pathname } = useLocation();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => { setMenu(false); setDrop(false); }, [pathname]);
  useEffect(() => { document.body.style.overflow = menu ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [menu]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setMenu(false); setDrop(false); } };
    const out = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setDrop(false); };
    addEventListener("keydown", key); addEventListener("mousedown", out);
    return () => { removeEventListener("keydown", key); removeEventListener("mousedown", out); };
  }, []);

  return (
    <header className="site-header sticky top-0 z-40 text-white">
      <div className="wrap flex h-[72px] items-center gap-4">
        <Link to="/" className="flex items-center gap-2.5 font-display text-[26px] font-bold tracking-tight"><Mark size={42} /><span className="max-[460px]:hidden">Tebesa</span></Link>
        <nav aria-label="Main" className="ms-auto hidden items-center gap-1 lg:flex">
          {MAIN.map(([to, label]) => <NavLink key={to} to={to} className={({ isActive }) => `navlink ${isActive ? "bg-white/10" : ""}`}>{label}</NavLink>)}
          <div ref={ref} className="relative">
            <button className="navlink flex items-center gap-1.5" aria-expanded={drop} aria-haspopup="true" onClick={() => setDrop(!drop)}>More
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden className="transition-transform" style={{ transform: drop ? "rotate(180deg)" : "none" }}><path d="m5 9 7 7 7-7" /></svg>
            </button>
            {drop && <div className="swap menu-pop absolute end-0 top-full mt-3 w-56 rounded-2xl bg-white p-2 text-ink">{MORE.map(([to, label]) => <Link key={to} to={to} className="block rounded-xl px-4 py-2.5 font-semibold hover:bg-lilac">{label}</Link>)}</div>}
          </div>
        </nav>
        <div className="ms-auto flex items-center gap-2 sm:gap-3 lg:ms-3"><LangMenu /><Link to="/login/" className="btn btn-line hidden min-h-[48px]! px-6! sm:inline-flex">Log in</Link><Link to="/join/" className="btn btn-gold min-h-[48px]! px-5! sm:px-7!">Join</Link></div>
        <button className="grid h-12 w-12 place-items-center rounded-full bg-white/10 ring-1 ring-inset ring-white/15 shrink-0 transition-colors hover:bg-white/18 lg:hidden" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} onClick={() => setMenu(!menu)}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden><path d={menu ? "M5 5l14 14M19 5 5 19" : "M3 7h18M3 13h18M3 19h18"} /></svg>
        </button>
      </div>
      {menu && (
        <nav aria-label="Mobile" className="swap aura fixed inset-x-0 bottom-0 top-[72px] overflow-y-auto lg:hidden">
          <div className="wrap flex min-h-full flex-col py-6">
            {[["/", "Home"], ...MAIN, ...MORE.slice(0, 3)].map(([to, label]) => <Link key={to} to={to} className="mnav-link border-b border-white/10 py-4 font-display text-[28px] font-bold leading-tight">{label}</Link>)}
            <div className="mt-8 grid grid-cols-2 gap-3"><Link to="/join/" className="btn btn-gold">Join</Link><Link to="/login/" className="btn btn-line">Log in</Link></div>
          </div>
        </nav>
      )}
    </header>
  );
}

function Footer() {
  const col = (title: string, links: string[][]) => (
    <div><p className="foot-head mb-5">{title}</p><ul className="space-y-3">{links.map(([to, l]) => <li key={to}><Link to={to} className="transition-colors hover:text-white hover:underline hover:decoration-gold hover:underline-offset-4">{l}</Link></li>)}</ul></div>
  );
  return (
    <footer className="aura text-white/70">
      <Tibeb height={44} />
      <div className="wrap grid gap-12 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr] lg:py-16">
        <div><p className="flex items-center gap-2.5 font-display text-[30px] font-bold text-white"><Mark size={46} />Tebesa</p><p className="mt-4 max-w-[34ch]">Dating for Ethiopians at home and abroad, in six languages.</p><Social /></div>
        {col("Tebesa", [["/join/", "Join"], ["/login/", "Log in"], ["/how-it-works/", "How it works"], ["/plus/", "Tebesa Plus"], ["/about-us/", "About us"]])}
        {col("Dating", [["/ethiopian-dating/", "Ethiopian dating"], ["/meet-ethiopian-singles/", "Meet Ethiopian singles"], ["/dating-in-addis-ababa/", "Dating in Addis Ababa"], ["/habesha-dating/", "Habesha dating"], ["/habesha-telegram-dating/", "Habesha Telegram dating"]])}
        {col("Help", [["/help/", "Questions"], ["/safety-and-privacy/", "Safety and privacy"], ["/privacy/", "Privacy"], ["/terms/", "Terms"]])}
      </div>
      <div className="wrap flex flex-wrap items-center justify-between gap-3 border-t border-white/10 py-6 text-[14.5px] text-white/60"><p>© {new Date().getFullYear()} Tebesa. Members must be 18 or older.</p><p className="flex flex-wrap gap-x-6 gap-y-2"><a href={`mailto:${EMAIL}`} dir="ltr" className="hover:text-white">{EMAIL}</a><a href={TELEGRAM} target="_blank" rel="noopener noreferrer" dir="ltr" className="hover:text-white">Telegram {TELEGRAM_NAME}</a></p></div>
    </footer>
  );
}

export default function Layout() {
  const { pathname, hash, key } = useLocation();
  useEffect(() => {
    const m = metaFor(pathname);
    document.title = tr(m.title);
    document.querySelector('meta[name="description"]')?.setAttribute("content", tr(m.description));
    document.querySelector('meta[name="robots"]')?.setAttribute("content", m.noindex ? "noindex, follow" : "index, follow, max-image-preview:large");
    if (m !== NOT_FOUND) document.querySelector('link[rel="canonical"]')?.setAttribute("href", urlFor(pathname));
  }, [pathname]);
  useEffect(() => {
    if (hash) { const el = document.getElementById(hash === "#login" ? "join" : hash.slice(1)); if (el) { el.scrollIntoView({ behavior: "instant" }); return; } }
    scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash, key]);
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-gold focus:p-3 focus:text-night">Skip to content</a>
      <Header />
      <main id="main" key={pathname} className={key === "default" ? "" : "page"}><Outlet /></main>
      <Footer />
    </>
  );
}
