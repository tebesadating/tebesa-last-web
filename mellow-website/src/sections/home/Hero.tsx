import Button from "../../components/Button";
import Container, { Eyebrow } from "../../components/Container";
import Portrait from "../../components/Portrait";
import Icon from "../../components/Icon";

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-peach/70 via-cream to-cream pt-28 pb-16 sm:pt-32 md:pt-36 lg:pb-24">
      <img src="/assets/images/blob-sun.svg" alt="" className="pointer-events-none absolute -right-40 top-16 w-[360px] opacity-50 animate-float-slow sm:-right-48 sm:top-10 sm:w-[640px] sm:opacity-60 lg:-right-20" />
      <Container className="relative grid items-center gap-14 lg:grid-cols-[1.05fr_1fr]">
        <div className="animate-[pop_.7s_ease_both]">
          <Eyebrow>Dating, minus the noise</Eyebrow>
          <h1 className="mt-6 text-[46px] font-medium leading-[0.98] sm:text-[64px] lg:text-[84px]">
            Meet someone who gets <em className="relative whitespace-nowrap font-normal italic text-coral">your pace
              <svg viewBox="0 0 220 16" className="absolute -bottom-2 left-0 w-full" aria-hidden="true"><path d="M3 11c50-9 140-12 214-4" fill="none" stroke="#FFC66E" strokeWidth="6" strokeLinecap="round" /></svg></em>.
          </h1>
          <p className="mt-7 max-w-[46ch] text-lg leading-relaxed text-plum-soft md:text-xl">
            Mellow is a slower, kinder way to date. Fewer, better matches. Profiles with real stories. Safety tools you can actually find.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button to="/#get-the-app" arrow>Get the app</Button>
            <Button to="/#how-it-works" variant="outline">How it works</Button>
          </div>
          <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold text-plum-soft">
            {["Photo-verified profiles", "Free to join", "No endless swiping"].map((t) => (
              <li key={t} className="flex items-center gap-2"><span className="grid h-6 w-6 place-items-center rounded-full bg-sage/40 text-[#2f6b45]"><Icon name="check" size={14} strokeWidth={3} /></span>{t}</li>
            ))}
          </ul>
        </div>

        <div className="relative mx-auto h-[440px] w-full max-w-[520px] sm:h-[540px]">
          <div className="absolute left-[2%] top-[8%] w-[46%] animate-float [--r:-6deg]">
            <Portrait seed={11} label="Illustrated portrait" className="aspect-[3/4] shadow-card" />
          </div>
          <div className="absolute right-[2%] top-0 w-[50%] animate-float-slow [--r:5deg] [animation-delay:-2s]">
            <Portrait seed={23} label="Illustrated portrait" className="aspect-[3/4] shadow-card" />
          </div>
          <div className="absolute bottom-0 left-[24%] w-[48%] animate-float [--r:-2deg] [animation-delay:-4s]">
            <Portrait seed={37} label="Illustrated portrait" className="aspect-[3/4] shadow-card ring-8 ring-cream" />
          </div>
          <div className="absolute left-0 top-[58%] flex items-center gap-2 rounded-full bg-white py-2 pl-2 pr-4 text-sm font-bold shadow-soft animate-[pop_.6s_.5s_both]">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-coral text-white"><Icon name="heart" size={16} /></span>It's a match!
          </div>
          <div className="absolute right-0 top-[52%] flex items-center gap-2 rounded-2xl bg-plum px-4 py-3 text-sm font-semibold text-cream shadow-soft animate-[pop_.6s_.8s_both]">
            <Icon name="chat" size={18} className="text-sun" />"Coffee on Saturday?"
          </div>
          <div className="absolute right-[10%] bottom-[6%] flex items-center gap-2 rounded-full bg-sage px-3 py-1.5 text-xs font-bold text-plum shadow-soft animate-[pop_.6s_1.1s_both]">
            <Icon name="shield" size={16} />Verified
          </div>
        </div>
      </Container>
    </section>
  );
}
