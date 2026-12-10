import type { ReactNode } from "react";
import Container, { Eyebrow } from "../../components/Container";
import Reveal from "../../components/Reveal";
import Portrait from "../../components/Portrait";
import Icon from "../../components/Icon";

function Split({ flip, eyebrow, title, text, points, visual, bg }: { flip?: boolean; eyebrow: string; title: string; text: string; points: string[]; visual: ReactNode; bg: string }) {
  return (
    <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
      <Reveal className={flip ? "lg:order-2" : ""}>
        <div className={`relative grid min-h-[380px] place-items-center overflow-hidden rounded-[40px] ${bg} p-8 sm:min-h-[460px]`}>{visual}</div>
      </Reveal>
      <Reveal delay={120}>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h3 className="mt-5 text-[34px] font-medium leading-tight md:text-5xl">{title}</h3>
        <p className="mt-5 max-w-[48ch] text-lg leading-relaxed text-plum-soft">{text}</p>
        <ul className="mt-7 space-y-3">
          {points.map((p) => (
            <li key={p} className="flex items-start gap-3 font-semibold"><span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-coral text-white"><Icon name="check" size={14} strokeWidth={3} /></span>{p}</li>
          ))}
        </ul>
      </Reveal>
    </div>
  );
}

const CHAT: [string, boolean][] = [
  ["Your answer about hiking made me laugh. Favourite trail?", false],
  ["The one with the waterfall halfway up! You?", true],
  ["Okay, now I need directions 😄", false],
];

export default function Features() {
  return (
    <section className="bg-sand/60 py-20 md:py-28">
      <Container className="space-y-24 md:space-y-32">
        <Split eyebrow="Profiles with depth" title="See the person, not just the photo."
          text="Prompts, values and little details give you something real to talk about from the first message."
          points={["Answer prompts in your own words", "Share what you're looking for, clearly", "Show your interests with tags"]} bg="bg-peach"
          visual={
            <div className="relative w-full max-w-[330px]">
              <Portrait seed={52} className="aspect-[4/5] shadow-card" label="Illustrated profile photo" />
              <div className="-mt-16 ml-6 -mr-3 rotate-[2deg] rounded-3xl bg-white p-5 shadow-card transition-transform duration-300 hover:rotate-0">
                <p className="text-xs font-bold uppercase tracking-widest text-coral">My perfect Sunday</p>
                <p className="mt-2 font-display text-xl leading-snug">"Farmers market, a long lunch, and a nap I won't apologise for."</p>
              </div>
            </div>} />
        <Split flip eyebrow="Easy openers" title="Conversations that start themselves."
          text="Every match comes with a few gentle conversation starters based on what you both enjoy."
          points={["Reply to a prompt with one tap", "Voice notes and photos when you're ready", "Read receipts are always optional"]} bg="bg-lilac/60"
          visual={
            <div className="w-full max-w-[360px] space-y-3">
              {CHAT.map(([t, me], i) => (
                <div key={i} className={`flex ${me ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[80%] rounded-3xl px-5 py-3.5 text-[15px] font-medium shadow-soft ${me ? "rounded-br-md bg-coral text-white" : "rounded-bl-md bg-white text-plum"}`}>{t}</div>
                </div>
              ))}
              <div className="flex items-center gap-2 pt-3">
                <span className="flex -space-x-3"><Portrait seed={61} className="h-10 w-10 ring-2 ring-white" rounded="rounded-full" /><Portrait seed={8} className="h-10 w-10 ring-2 ring-white" rounded="rounded-full" /></span>
                <span className="text-sm font-semibold text-plum-soft">typing…</span>
              </div>
            </div>} />
        <Split eyebrow="Video first" title="Say hello face to face, safely."
          text="A quick in-app video call helps you check the vibe before you meet. No phone numbers needed."
          points={["Calls only after you both agree", "Your number stays private", "End or report a call in one tap"]} bg="bg-sage/50"
          visual={
            <div className="relative w-full max-w-[380px]">
              <Portrait seed={74} className="aspect-[4/3] shadow-card" label="Illustrated video call" />
              <Portrait seed={19} className="absolute -bottom-6 -right-2 aspect-[3/4] w-[34%] shadow-card ring-4 ring-white" rounded="rounded-2xl" />
              <div className="absolute bottom-4 left-4 flex gap-2">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-white/90 text-plum"><Icon name="video" size={20} /></span>
                <span className="grid h-11 w-11 place-items-center rounded-full bg-coral text-white"><Icon name="close" size={20} /></span>
              </div>
            </div>} />
      </Container>
    </section>
  );
}
