import type { ReactNode } from "react";
import { LANGS } from "../data";
import { Mark, Portrait } from "./ui";

/** Phone frame. The screens below mirror the real Tebesa app. */
export function Phone({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`phone relative aspect-[300/610] w-[300px] max-w-full shrink-0 overflow-hidden rounded-[46px] border-[9px] border-[#0d0a24] bg-paper text-ink ${className}`}>
      <span className="phone-island" aria-hidden />
      <div className="flex h-full flex-col text-[13px] leading-snug">
        <div className="flex h-8 shrink-0 items-center justify-between px-5 text-[11px] font-semibold"><span>9:41</span><span className="h-2.5 w-5 rounded-[3px] border border-ink/60 p-px"><span className="block h-full w-4/5 rounded-[1px] bg-ink/70" /></span></div>
        {children}
      </div>
    </div>
  );
}

const Round = ({ d, color, size = 46 }: { d: string; color: string; size?: number }) => (
  <span className="grid place-items-center rounded-full bg-white shadow-[0_4px_14px_rgb(0_0_0/.12)]" style={{ width: size, height: size, color }}>
    <svg width={size * 0.46} height={size * 0.46} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d={d} /></svg>
  </span>
);
const X = "M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4l5.6 5.6L5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6z";
const STAR = "m12 17.3 6.2 3.7-1.6-7L22 9.2l-7.2-.6L12 2 9.2 8.6 2 9.2 7.5 14l-1.7 7z";
const HEART = "m12 21-1.5-1.3C5.4 15 2 12 2 8.3A5.3 5.3 0 0 1 7.5 3 6 6 0 0 1 12 5a6 6 0 0 1 4.5-2A5.3 5.3 0 0 1 22 8.3c0 3.8-3.4 6.8-8.6 11.4z";

export function DiscoverScreen({ name = "Hana", age = 27, place = "Addis Ababa", pct = 92, look = 0 }) {
  return (
    <>
      <div className="relative mx-2.5 min-h-0 flex-1 overflow-hidden rounded-[20px]">
        <Portrait look={look} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-x-2 top-2 flex gap-1"><i className="h-1 flex-1 rounded bg-white" /><i className="h-1 flex-1 rounded bg-white/40" /><i className="h-1 flex-1 rounded bg-white/40" /></div>
        <span className="absolute right-3 top-5 rounded-full bg-night/75 px-2.5 py-1 text-[11px] font-bold text-white">{pct}% match</span>
        <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/80 to-transparent p-4 pt-16 text-white">
          <p className="text-[24px] font-bold leading-none">{name} <span className="font-normal">{age}</span></p>
          <p className="mt-1.5">{place}</p>
          <div className="mt-2.5 flex gap-1.5">{["Coffee", "Hiking", "Jazz"].map((t) => <span key={t} className="rounded-full bg-white/22 px-2.5 py-1 text-[11px] font-semibold">{t}</span>)}</div>
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-center gap-5 py-4"><Round d={X} color="#64748B" size={52} /><Round d={STAR} color="#5B4CF0" size={42} /><Round d={HEART} color="#14B8A6" size={52} /></div>
    </>
  );
}

export function HomeScreen({ lang }: { lang: (typeof LANGS)[number] }) {
  return (
    <div dir={lang.rtl ? "rtl" : "ltr"} lang={lang.code} className="swap min-h-0 flex-1 overflow-hidden px-4" key={lang.code}>
      <div className="flex items-center gap-2.5 py-2"><Portrait look={3} className="h-10 w-10 rounded-full" /><div><p className="text-[12px] text-soft">{lang.hi}</p><p className="text-[17px] font-bold leading-none">Selam</p></div></div>
      <div className="mt-1 rounded-[20px] bg-indigo p-4 text-white"><p className="max-w-[80%] font-display text-[19px] font-bold leading-tight">{lang.hero}</p><span className="mt-4 inline-block h-2 w-16 rounded bg-white/50" /></div>
      <div className="mt-3 grid grid-cols-3 gap-2">{[[4, lang.likes], [2, lang.matches], [1, lang.unread]].map(([n, l]) => <div key={String(l)} className="rounded-2xl bg-lilac p-2.5"><p className="text-[19px] font-bold leading-none">{n}</p><p className="mt-1 text-[10px] leading-tight text-soft">{l}</p></div>)}</div>
      <div className="mt-4 flex items-baseline justify-between gap-2"><p className="text-[15px] font-bold leading-tight">{lang.picks}</p><p className="shrink-0 text-[11px] font-semibold text-indigo">{lang.all}</p></div>
      <div className="mt-2.5 grid grid-cols-2 gap-2.5">{[1, 2].map((l) => <img key={l} src={`/hero/pick-${l}.jpg`} alt="" width={400} height={824} loading="lazy" className="h-[260px] w-full rounded-2xl object-cover" />)}</div>
    </div>
  );
}

export function ChatScreen() {
  const msgs: [boolean, string][] = [[false, "Wait, you cook? What's your best dish?"], [true, "Doro wat. It takes me all Sunday."], [false, "So I should keep Sunday free"], [true, "Bring injera and you can stay for buna"], [false, "Deal. Which Sunday?"]];
  return (
    <>
      <div className="flex shrink-0 items-center gap-2.5 border-b border-line px-4 pb-2.5"><Portrait look={1} className="h-9 w-9 rounded-full" /><div><p className="text-[15px] font-bold leading-none">Dawit</p><p className="mt-1 text-[11px] text-soft">Active recently</p></div></div>
      <div className="flex min-h-0 flex-1 flex-col justify-end gap-2 px-3.5 pb-3">{msgs.map(([me, t]) => <p key={t} className={`max-w-[80%] px-3.5 py-2.5 ${me ? "self-end rounded-[18px_18px_4px_18px] bg-indigo text-white" : "self-start rounded-[18px_18px_18px_4px] bg-lilac"}`}>{t}</p>)}</div>
      <div className="m-3 mt-0 flex shrink-0 items-center gap-2"><span className="flex-1 rounded-full bg-lilac px-4 py-3 text-soft">Type a message</span><span className="grid h-10 w-10 place-items-center rounded-full bg-indigo text-white"><svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M2 21 23 12 2 3v7l15 2-15 2z" /></svg></span></div>
    </>
  );
}

export function ProfileScreen() {
  const goals = [["💞", "Long-term partner", true], ["😍", "Long-term, open to short"], ["🎉", "Short-term fun"], ["👋", "New friends"]] as [string, string, boolean?][];
  return (
    <div className="min-h-0 flex-1 overflow-hidden px-4 pt-2">
      <p className="font-display text-[23px] font-bold leading-tight">Complete your profile</p>
      <p className="mb-2 mt-4 text-[11px] font-semibold text-soft">Relationship goals</p>
      <div className="grid grid-cols-2 gap-2">{goals.map(([e, t, on]) => <div key={t} className={`rounded-2xl border-2 p-2.5 text-center ${on ? "border-indigo bg-indigo/8 font-bold text-indigo" : "border-transparent bg-lilac"}`}><p className="text-[20px]">{e}</p><p className="text-[11px] leading-tight">{t}</p></div>)}</div>
      <p className="mb-2 mt-4 text-[11px] font-semibold text-soft">Religion</p>
      <div className="flex flex-wrap gap-1.5">{["Ethiopian Orthodox", "Muslim", "Protestant", "Catholic"].map((t, i) => <span key={t} className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold ${i === 0 ? "border-indigo bg-indigo/10 text-indigo" : "border-transparent bg-lilac"}`}>{t}</span>)}</div>
      <p className="mb-2 mt-4 text-[11px] font-semibold text-soft">Region</p>
      <div className="rounded-xl border-2 border-indigo px-3 py-2.5 font-semibold">Oromia</div>
      <div className="mt-5 rounded-full bg-indigo py-3 text-center font-bold text-white">Continue</div>
    </div>
  );
}

export function PlusScreen() {
  return (
    <div className="-mt-8 flex min-h-0 flex-1 flex-col items-center bg-indigo px-5 pt-16 text-white">
      <Mark size={60} /><p className="mt-2 font-display text-[27px] font-bold">Tebesa Plus</p>
      <ul className="mt-7 w-full space-y-4 text-[14px] font-semibold">{["See who likes you", "More likes and swipes every day", "Rewind your last swipe", "3 messages a day", "Ghost Mode"].map((t) => <li key={t} className="flex items-center gap-3"><span className="grid h-8 w-8 place-items-center rounded-full bg-white/18"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" aria-hidden><path d="m5 12 5 5 9-10" /></svg></span>{t}</li>)}</ul>
    </div>
  );
}
