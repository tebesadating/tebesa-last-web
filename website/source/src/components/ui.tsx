import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { APK, APK_INFO, BOT, BOT_NAME, PLANS, type QA, CARD_PAYMENTS } from "../data";

/** Adds "in" once the element scrolls into view. */
function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin: "0px 0px -8% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, seen] as const;
}

export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const [ref, seen] = useInView<HTMLDivElement>();
  return <div ref={ref} className={`rv ${seen ? "in" : ""} ${className}`} style={{ "--d": `${delay}ms` } as CSSProperties}>{children}</div>;
}

export function Mark({ size = 32 }: { size?: number }) {
  return <img src="/logo.svg" alt="" width={size} height={size} className="shrink-0" />;
}

/** Woven border inspired by tibeb, the patterned edge of Ethiopian cotton dress. It weaves in from the left. */
export function Tibeb({ height = 56, base = "#1D1547", a = "#5B4CF0", b = "#14B8A6", c = "#F5A524", className = "" }: { height?: number; base?: string; a?: string; b?: string; c?: string; className?: string }) {
  const id = useId().replace(/:/g, "");
  const [ref, seen] = useInView<HTMLDivElement>();
  return (
    <div ref={ref} aria-hidden className={className} style={{ height, background: base }}>
      <svg className={`weave ${seen ? "in" : ""}`} width="100%" height={height} style={{ display: "block" }}>
        <defs>
          <pattern id={id} width={height * 1.5} height={height} patternUnits="userSpaceOnUse" viewBox="0 0 84 56">
            <path d="M0 0h84v5H0zM0 51h84v5H0z" fill={a} />
            <path d="M0 9h84v2H0zM0 45h84v2H0z" fill={c} />
            <path d="M42 13 63 28 42 43 21 28z" fill={a} />
            <path d="M42 18 56 28 42 38 28 28z" fill={c} />
            <path d="M42 23 49 28 42 33 35 28z" fill={base} />
            <path d="M0 13v30l21-15zM84 13v30L63 28z" fill={b} />
            <path d="M0 21v14l10-7zM84 21v14l-10-7z" fill={base} />
            <path d="M7 13h24L21 20zM53 13h24l-14 7zM7 43h24l-10-7zM53 43h24l-14-7z" fill={b} opacity=".55" />
          </pattern>
        </defs>
        <rect width="100%" height={height} fill={`url(#${id})`} />
      </svg>
    </div>
  );
}

/** Drawn stand-in for a photo: a person in a white netela with a woven edge. Swap for real photos later. */
export function Portrait({ look = 0, className = "" }: { look?: number; className?: string }) {
  const L = [
    { bg: "#C9C1FF", skin: "#8A5638", hair: "#1E1410", band: "#5B4CF0" },
    { bg: "#9FE3DA", skin: "#6E422B", hair: "#15100D", band: "#0B3F43" },
    { bg: "#FFD58F", skin: "#A36A45", hair: "#2A1A12", band: "#B4531A" },
    { bg: "#F3C2CF", skin: "#7B4A30", hair: "#1A1210", band: "#5B4CF0" },
  ][look % 4];
  const long = look % 2 === 0;
  return (
    <svg viewBox="0 0 200 260" preserveAspectRatio="xMidYMid slice" className={className} role="img" aria-label="Illustrated profile picture">
      <rect width="200" height="260" fill={L.bg} />
      <circle cx="160" cy="46" r="62" fill="#fff" opacity=".28" />
      {long ? <path d="M52 104c0-40 22-62 48-62s48 22 48 62v70H52z" fill={L.hair} /> : <circle cx="100" cy="86" r="52" fill={L.hair} />}
      <path d="M18 260c2-52 34-76 82-76s80 24 82 76z" fill="#FFFDF8" />
      <path d="M84 150h32v36c0 10-32 10-32 0z" fill={L.skin} />
      <ellipse cx="100" cy="114" rx="36" ry="43" fill={L.skin} />
      <path d={long ? "M63 106c4-34 24-46 37-46s33 12 37 46c-14-22-30-28-37-28s-23 6-37 28z" : "M62 100c6-28 24-38 38-38s32 10 38 38c-18-14-58-14-76 0z"} fill={L.hair} />
      <circle cx="87" cy="114" r="3.4" fill="#1A1010" /><circle cx="113" cy="114" r="3.4" fill="#1A1010" />
      <path d="M87 132q13 11 26 0" stroke="#1A1010" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M62 194 100 236l38-42 12 6-50 54-50-54z" fill={L.band} />
      <path d="m100 240 6 7-6 7-6-7zM80 218l6 7-6 7-6-7zM120 218l6 7-6 7-6-7z" fill="#F5A524" />
    </svg>
  );
}

export function Accordion({ items }: { items: QA[] }) {
  const [open, setOpen] = useState<number | null>(0);
  const id = useId();
  return (
    <div className="grid gap-3">
      {items.map((it, i) => (
        <div key={it.q} className="faq-item px-5 sm:px-7">
          <h3 className="font-sans! tracking-normal!">
            <button className="flex w-full items-center justify-between gap-6 py-5 text-start text-[18px] font-semibold leading-snug transition-colors hover:text-indigo sm:text-[19px]" aria-expanded={open === i} aria-controls={`${id}${i}`} onClick={() => setOpen(open === i ? null : i)}>
              {it.q}
              <span className="faq-ico shrink-0" aria-hidden><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden><path d="M12 4v16M4 12h16" /></svg></span>
            </button>
          </h3>
          <div id={`${id}${i}`} className={`acc ${open === i ? "open" : ""}`}><div><p className="max-w-[62ch] pb-6 leading-relaxed text-soft">{it.a}</p></div></div>
        </div>
      ))}
    </div>
  );
}

/** Telegram's logo, used for the "join on Telegram" buttons. */
export function TelegramLogo({ size = 26 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="#fff" aria-hidden className="shrink-0"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" /></svg>;
}

const Chevron = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="go ms-auto shrink-0 opacity-60 max-[380px]:hidden"><path d="m9 5 7 7-7 7" /></svg>;

/** The two big ways in: download the Android app, or join through the Telegram bot. */
export function GetButtons() {
  const box = "get-tile flex min-h-[92px] items-center gap-4 rounded-[26px] px-5 py-4 sm:gap-5 sm:px-7";
  return (
    <div className="grid gap-4">
      <a href={APK} download="tebesa-dating.apk" className={`${box} bg-white text-ink`}>
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[linear-gradient(180deg,#6d5ff5,#5b4cf0)] text-white shadow-[0_10px_22px_-10px_rgb(91_76_240/.9)]"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3v12m-5-5 5 5 5-5M4 20h16" /></svg></span>
        <span><span className="block font-display text-[clamp(20px,2vw,26px)] font-bold leading-tight">Download the Tebesa app</span><span className="mt-1 block text-[16px] text-soft">{APK_INFO}</span></span>
        <Chevron />
      </a>
      <a href={BOT} target="_blank" rel="noopener noreferrer" className={`${box} bg-[linear-gradient(135deg,#2aa3e0,#1b8fcb_55%,#1677ad)] text-white`}>
        <span className="shrink-0"><TelegramLogo size={56} /></span>
        <span><span className="block font-display text-[clamp(20px,2vw,26px)] font-bold leading-tight">Or join on our Telegram bot</span><span className="mt-1 block text-[17px] font-semibold">{BOT_NAME}</span></span>
        <Chevron />
      </a>
    </div>
  );
}

/** Plan cards. Card payments (US dollars) are switched off for now: set CARD_PAYMENTS in data.ts to show them again. */
export function Plans({ dark = false }: { dark?: boolean }) {
  const [usd, setUsd] = useState(false);
  return (
    <div>
      {CARD_PAYMENTS && <div role="group" aria-label="Currency" className={`mb-8 inline-flex rounded-full p-1.5 ${dark ? "bg-white/12" : "bg-lilac"}`}>
        {[["Birr (telebirr)", false], ["US dollars (card)", true]].map(([label, v]) => (
          <button key={String(label)} aria-pressed={usd === v} onClick={() => setUsd(v as boolean)} className={`rounded-full px-4 py-2.5 text-[15px] font-semibold transition-colors sm:px-6 ${usd === v ? "bg-white text-ink" : dark ? "text-white" : "text-soft"}`}>{label as string}</button>
        ))}
      </div>}
      <div className="grid gap-5 md:grid-cols-3">
        {PLANS.map((p) => (
          <div key={p.id} className={`plan flex flex-col ${p.id === "month" ? "plan-best md:-translate-y-3 md:hover:-translate-y-5" : "card text-ink"}`}>
            {p.id === "month" && <span className="crown" aria-hidden><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5z" /></svg></span>}
            <h3 className="h3">{p.name}</h3>
            <p key={String(usd)} className={`swap mt-4 font-display text-[clamp(40px,4vw,52px)] font-bold leading-none tracking-tight ${p.id === "month" ? "price-gold" : ""}`}>{usd ? p.usd : p.birr}</p>
            <p className={`mt-3 mb-6 ${p.id === "month" ? "text-white/75" : "text-soft"}`}>{usd ? p.usdNote : "One payment. Buy again to add more days."}</p>
            {usd
              ? <a className="btn btn-indigo mt-auto" href="/app/">Pay {p.usd} by card</a>
              : <p className={`mt-auto rounded-2xl px-4 py-3.5 text-[15px] font-semibold ${p.id === "month" ? "bg-white/10 text-white ring-1 ring-inset ring-white/15" : "bg-lilac"}`}>Pay inside the app with telebirr</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
