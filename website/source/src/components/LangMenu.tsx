import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { locale, LOCALES, prefix } from "../i18n";

/** The language button at the top of every page. Each choice opens this same page in that language. */
export default function LangMenu() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const out = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener("keydown", key); addEventListener("mousedown", out);
    return () => { removeEventListener("keydown", key); removeEventListener("mousedown", out); };
  }, []);
  return (
    <div ref={ref} className="relative">
      <button className="flex h-12 items-center gap-2 rounded-full bg-white/10 px-3.5 text-[15.5px] font-semibold ring-1 ring-inset ring-white/15 transition-colors hover:bg-white/18" aria-label="Change language" aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><circle cx="12" cy="12" r="9.5" /><path d="M2.5 12h19M12 2.5c3 2.8 4 6 4 9.500s-1 6.700-4 9.500c-3-2.800-4-6-4-9.500s1-6.700 4-9.500z" /></svg>
        <span>{locale().short}</span>
      </button>
      {open && (
        <ul className="swap menu-pop absolute end-0 top-full mt-3 w-56 rounded-2xl bg-white p-2 text-ink">
          {LOCALES.map((l) => (
            <li key={l.code}>
              <a href={prefix(l.code) + pathname} lang={l.code} hrefLang={l.code} aria-current={l.code === locale().code ? "true" : undefined} className={`flex items-center justify-between rounded-xl px-4 py-2.5 text-[17px] font-semibold hover:bg-lilac ${l.code === locale().code ? "bg-lilac text-indigo" : ""}`}>{l.name}</a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
