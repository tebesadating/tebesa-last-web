import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChatScreen, DiscoverScreen, HomeScreen, Phone, ProfileScreen } from "../components/Phone";
import AuthCard from "../components/AuthCard";
import { Accordion, GetButtons, Plans, Reveal, Tibeb } from "../components/ui";
import { LANGS, STARTERS } from "../data";
import { PAGE_FAQ } from "../seo";
import { CityGrid } from "./Guides";
import { locale } from "../i18n";

function Hero() {
  // "/#login" opens the box on Log in; "/#join" (or nothing) on Join.
  const { hash } = useLocation();
  const [mode, setMode] = useState<"join" | "login">("join");
  useEffect(() => setMode(hash === "#login" ? "login" : "join"), [hash]);
  return (
    <section className="aura hero-aura overflow-hidden text-white">
      <div className="wrap grid gap-x-14 gap-y-9 pt-10 pb-16 lg:grid-cols-[1.15fr_.85fr] lg:grid-rows-[auto_1fr] lg:pt-16 lg:pb-16">
        <div className="min-w-0">
          <div className="hero-stage">
            {/* To use your own photos, replace the three files in public/hero (keep the names). */}
            <div className="hero-cards" aria-hidden>{[1, 2, 3].map((n) => <img key={n} src={`/hero/card-${n}.jpg`} alt="" width={600} height={780} />)}</div>
            <h1 className="h1 hero-words"><span>The Ethiopian dating&nbsp;app</span>{" "}<span>where Habesha hearts&nbsp;meet.</span></h1>
          </div>
          <p className="lead mt-6 text-white/80">Tebesa is for singles everywhere, whether you live in Adama, Atlanta or Abu Dhabi. <Link to="/how-it-works/" className="font-semibold whitespace-nowrap text-white underline decoration-2 underline-offset-4 hover:text-gold">See how it works</Link></p>
        </div>
        <div id="join" className="flex min-w-0 scroll-mt-[88px] justify-center lg:row-span-2 lg:items-center lg:justify-end"><AuthCard initial={mode} /></div>
        <div className="mx-auto w-full max-w-[560px] min-w-0 lg:mx-0"><GetButtons /></div>
      </div>
      <Tibeb height={72} className="relative" />
    </section>
  );
}
function Languages() {
  const [i, setI] = useState(0);
  return (
    <section className="band wash">
      <div className="wrap grid items-center gap-x-16 gap-y-12 lg:grid-cols-[1.1fr_.9fr]">
        <Reveal>
          <h2 className="h2 kick">Chat in the language you think in</h2>
          <p className="lead mt-6 text-soft">Tebesa speaks six. Choose one and watch the app change.</p>
          <div className="mt-9 grid max-w-[520px] grid-cols-2 gap-3" role="group" aria-label="Choose a language">
            {LANGS.map((l, n) => <button key={l.code} aria-pressed={i === n} onClick={() => setI(n)} className="pill min-h-[60px] rounded-2xl px-5 text-start text-[18px] font-semibold">{l.name}</button>)}
          </div>
        </Reveal>
        <Reveal delay={120} className="glow float flex justify-center"><Phone><HomeScreen lang={LANGS[i]} /></Phone></Reveal>
      </div>
    </section>
  );
}

const TABS = [
  { name: "Say what you want", title: "No more “so what are you looking for?”", body: "Your goal, your faith and where you're from are on your profile from the start. Nobody has to bring it up on the third date.", screen: <ProfileScreen />, bg: "#0B3F43" },
  { name: "Find your people", title: "Close to home, or across the world", body: "Look in one region, all of Ethiopia or anywhere. Each card shows how much you two have in common.", screen: <DiscoverScreen name="Meron" age={29} place="Hawassa, Sidama" pct={88} look={2} />, bg: "#4536CF" },
  { name: "Start talking", title: "From hello to Sunday lunch", body: "When you both say yes, the chat opens. Stuck for words? Tebesa suggests a first line from their profile.", screen: <ChatScreen />, bg: "#1D1547" },
];
function Features() {
  const [i, setI] = useState(0);
  const t = TABS[i];
  return (
    <section className="tint transition-colors duration-500" style={{ background: t.bg }}>
      <div className="wrap band text-white">
        <div role="tablist" aria-label="Features" className="chips -mx-5 flex gap-2.5 overflow-x-auto px-5">
          {TABS.map((x, n) => <button key={x.name} id={`tab${n}`} role="tab" aria-selected={i === n} aria-controls="panel" tabIndex={i === n ? 0 : -1} onClick={() => setI(n)}
            onKeyDown={(e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { const m = (n + d + TABS.length) % TABS.length; setI(m); document.getElementById(`tab${m}`)?.focus(); } }}
            className={`shrink-0 rounded-full px-6 py-3 font-semibold transition-colors ${i === n ? "bg-white text-ink shadow-[0_12px_28px_-14px_rgb(0_0_0/.6)]" : "bg-white/10 ring-1 ring-white/15 ring-inset hover:bg-white/18"}`}>{x.name}</button>)}
        </div>
        <div id="panel" role="tabpanel" aria-labelledby={`tab${i}`} key={i} className="swap mt-12 grid items-center gap-x-16 gap-y-12 lg:grid-cols-[1.2fr_.8fr]">
          <div><h2 className="h2">{t.title}</h2><p className="lead mt-6 text-white/85">{t.body}</p></div>
          <div className="glow float flex justify-center"><Phone>{t.screen}</Phone></div>
        </div>
      </div>
    </section>
  );
}

function Starters() {
  const rail = useRef<HTMLDivElement>(null);
  const go = (d: number) => rail.current?.scrollBy({ left: d * 380 * (locale().rtl ? -1 : 1), behavior: "smooth" });
  return (
    <section className="band overflow-hidden">
      <div className="wrap mb-10 flex flex-wrap items-end justify-between gap-6">
        <h2 className="h2 kick max-w-[15ch]">Better than “hi dear”</h2>
        <div className="flex gap-3">{([[-1, "Previous", "m15 5-7 7 7 7"], [1, "Next", "m9 5 7 7-7 7"]] as [number, string, string][]).map(([d, l, p]) => <button key={l} aria-label={l} onClick={() => go(d)} className="grid h-14 w-14 place-items-center rounded-full bg-white shadow-[0_0_0_1px_var(--color-line),0_10px_24px_-16px_rgb(29_21_71/.5)] transition-colors hover:bg-indigo hover:text-white"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" className="rtl:-scale-x-100" aria-hidden><path d={p} /></svg></button>)}</div>
      </div>
      <div ref={rail} className="rail" tabIndex={0} role="region" aria-label="Conversation starters">
        {STARTERS.map((s) => <figure key={s.q} className="flex min-h-[380px] w-[min(360px,82vw)] flex-col justify-between rounded-[28px] p-8 shadow-[inset_0_0_0_1px_rgb(255_255_255/.12),0_24px_50px_-30px_rgb(29_21_71/.55)] transition-transform duration-300 hover:-translate-y-1.5" style={{ background: s.bg, color: s.fg }}><p className="font-display text-[36px] font-bold leading-[1.08] tracking-tight">{s.q}</p><figcaption className="text-[18px] opacity-90">{s.why}</figcaption></figure>)}
      </div>
    </section>
  );
}

function SafetyBand() {
  const rows = [["Block in two taps", "They can't message you or see your profile again."], ["Report anyone", "Our team looks at it. The person won't know it was you."], ["Ghost Mode", "Only people you've liked can see you. Part of Tebesa Plus."]];
  return (
    <section className="aura-pine text-white">
      <Tibeb height={44} base="#0B3F43" a="#14B8A6" b="#F5A524" c="#9FE3DA" />
      <div className="wrap band grid gap-x-16 gap-y-12 lg:grid-cols-2">
        <Reveal><h2 className="h2 kick">You decide who gets close</h2><p className="lead mt-6 mb-9 text-white/85">Leave any conversation, for any reason, whenever you like.</p><Link to="/safety-and-privacy/" className="btn btn-line">Read our safety tips</Link></Reveal>
        <div>{rows.map(([t, b], n) => <Reveal key={t} delay={n * 90}><div className="safe-row border-t border-white/15 py-7"><h3 className="h3">{t}</h3><p className="mt-2 text-white/80">{b}</p></div></Reveal>)}</div>
      </div>
    </section>
  );
}

function Intro() {
  const items: [string, ReactNode][] = [
    ["Meet Ethiopian singles", <>Women and men from Addis Ababa to Jimma, and Ethiopians living abroad. <Link to="/meet-ethiopian-singles/" className="link">How to meet singles</Link></>],
    ["Discover people", "Choose who you see by region, age and religion. Look through their photos and bio, then like or pass."],
    ["Match when it's mutual", "When you both like each other, it's a match and your chat opens."],
    ["Talk in private", "Other members can't see your chats. Take your time, and meet when you're both ready."],
    ["Protect your account", <>Nobody sees your Telegram username, and you can block or report anyone. <Link to="/safety-and-privacy/" className="link">Safety and privacy</Link></>],
    ["Join free", <>Use the Android app or our Telegram dating bot. Add your photos and start. <Link to="/join/" className="link">Join now</Link></>],
  ];
  return (
    <section id="about" className="bg-lilac"><div className="wrap band">
      <Reveal><h2 className="h2 kick max-w-[18ch]">Online dating in Ethiopia, made simple</h2><p className="lead mt-6 text-soft">Tebesa Dating is a free Ethiopian and Habesha dating site and app for singles aged 18 and over who want to meet Ethiopian singles in Ethiopia and worldwide, for love, marriage or friendship.</p></Reveal>
      <div className="feat mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">{items.map(([t, b]) => <div key={t}><h3 className="h3">{t}</h3><p className="mt-2 text-soft">{b}</p></div>)}</div>
    </div></section>
  );
}

function Cities() {
  return (
    <section className="pt-[clamp(72px,9vw,136px)]"><div className="wrap">
      <h2 className="h2 kick">Dating in Ethiopia, city by city</h2><p className="lead mt-6 mb-10 text-soft">Choose your region and meet people close by. New to dating here? Read our <Link to="/ethiopian-dating/" className="link">guide to Ethiopian dating</Link>.</p>
      <CityGrid />
    </div></section>
  );
}

export default function Home() {
  return (
    <>
      <Hero /><Languages /><Features /><Starters /><Intro /><SafetyBand /><Cities />
      <section className="band"><div className="wrap">
        <Reveal><h2 className="h2 kick">Free to use. Plus when you want more.</h2><p className="lead mt-6 mb-10 text-soft">Matching and chatting cost nothing. <Link to="/plus/" className="link">See what Tebesa Plus adds</Link></p></Reveal>
        <Plans />
      </div></section>
      <section className="bg-lilac"><div className="wrap band grid gap-x-16 gap-y-10 lg:grid-cols-[.8fr_1.2fr]">
        <div><h2 className="h2 kick">Good questions</h2><p className="mt-6"><Link to="/help/" className="link">See all questions</Link></p></div>
        <Accordion items={PAGE_FAQ["/"].map((f) => ({ ...f, group: "" }))} />
      </div></section>
      <section id="get" className="aura scroll-mt-[72px] text-white"><div className="wrap band grid items-center gap-x-16 gap-y-10 lg:grid-cols-2">
        <div><h2 className="h2 kick max-w-[14ch]">Your person might already be here</h2><p className="lead mt-6 text-white/85">Get the app on Android. On iPhone or a computer, join on Telegram.</p></div>
        <GetButtons />
      </div></section>
    </>
  );
}
