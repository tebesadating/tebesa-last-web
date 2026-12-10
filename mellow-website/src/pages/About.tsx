import Container, { Eyebrow, PageHero } from "../components/Container";
import Reveal from "../components/Reveal";
import Portrait from "../components/Portrait";
import Button from "../components/Button";
import Icon, { type IconName } from "../components/Icon";

const VALUES: { icon: IconName; title: string; text: string; bg: string }[] = [
  { icon: "leaf", title: "Slow is fine", text: "We show fewer people, more thoughtfully. You never have to keep up with a feed.", bg: "bg-sage/50" },
  { icon: "heart", title: "Kindness first", text: "Clear community rules and quick action when someone breaks them.", bg: "bg-peach" },
  { icon: "eye", title: "Be yourself", text: "Profiles are built around stories and values, so you can show up as you are.", bg: "bg-lilac/60" },
  { icon: "shield", title: "Safety by design", text: "Safety tools sit in plain sight, not buried three menus deep.", bg: "bg-sun/50" },
];

const STEPS = [
  ["The idea", "Dating apps felt rushed and noisy. We wanted something closer to meeting a friend of a friend."],
  ["The first version", "A short daily list instead of endless swiping, plus prompts that start real conversations."],
  ["Safety at the centre", "Photo verification, video calls and one-tap reporting became part of every match."],
  ["Today", "A small, caring team building a calmer place to meet people — one conversation at a time."],
];

export default function About() {
  return (
    <>
      <PageHero eyebrow="About Mellow" title={<>Dating, made a little <em className="italic text-coral">gentler</em>.</>}
        intro="Mellow started with a simple question: what if meeting someone online felt as relaxed as meeting them at a friend's dinner party? Everything we build comes back to that." />

      <section className="py-16 md:py-24">
        <Container className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <Reveal className="grid grid-cols-2 gap-4">
            <Portrait seed={81} className="aspect-[3/4] translate-y-8 shadow-card" label="Illustrated team member" />
            <Portrait seed={12} className="aspect-[3/4] shadow-card" label="Illustrated team member" />
          </Reveal>
          <Reveal delay={120}>
            <Eyebrow>Our mission</Eyebrow>
            <h2 className="mt-5 text-4xl font-medium leading-tight md:text-5xl">Help people form real connections, without the pressure.</h2>
            <p className="mt-6 text-lg leading-relaxed text-plum-soft">We believe good relationships start with good conversations. So we designed Mellow to slow things down: fewer matches, richer profiles, and tools that make it easy to talk — and easy to leave when something doesn't feel right.</p>
            <p className="mt-4 text-lg leading-relaxed text-plum-soft">Whether you're looking for a partner or simply want to meet new people, you set the pace.</p>
          </Reveal>
        </Container>
      </section>

      <section id="values" className="scroll-mt-20 bg-sand/60 py-20 md:py-28">
        <Container>
          <Reveal className="max-w-2xl">
            <Eyebrow>Our values</Eyebrow>
            <h2 className="mt-5 text-4xl font-medium leading-tight md:text-[56px]">What we stand for.</h2>
          </Reveal>
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((v, i) => (
              <Reveal key={v.title} delay={i * 100}>
                <article className="group h-full rounded-[32px] bg-white p-7 shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card">
                  <span className={`grid h-14 w-14 place-items-center rounded-2xl ${v.bg} transition-transform duration-300 group-hover:scale-110`}><Icon name={v.icon} size={26} /></span>
                  <h3 className="mt-7 text-2xl font-medium">{v.title}</h3>
                  <p className="mt-3 leading-relaxed text-plum-soft">{v.text}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section className="py-20 md:py-28">
        <Container className="grid gap-14 lg:grid-cols-[1fr_1.3fr]">
          <Reveal>
            <Eyebrow>Our story</Eyebrow>
            <h2 className="mt-5 text-4xl font-medium leading-tight md:text-[56px]">How Mellow came together.</h2>
          </Reveal>
          <ol className="relative border-l-2 border-dashed border-line pl-8">
            {STEPS.map(([title, text], i) => (
              <Reveal as="li" key={title} delay={i * 100} className="relative pb-12 last:pb-0">
                <span className="absolute -left-[45px] top-0 grid h-8 w-8 place-items-center rounded-full bg-coral text-sm font-bold text-white ring-4 ring-cream">{i + 1}</span>
                <h3 className="text-2xl font-medium">{title}</h3>
                <p className="mt-2 max-w-[52ch] leading-relaxed text-plum-soft">{text}</p>
              </Reveal>
            ))}
          </ol>
        </Container>
      </section>

      <section className="pb-20 md:pb-28">
        <Container>
          <Reveal>
            <div className="flex flex-col items-center gap-8 rounded-[40px] bg-peach px-6 py-14 text-center md:rounded-[56px] md:py-20">
              <div className="flex -space-x-4">
                {[3, 17, 29, 44, 58].map((s) => <Portrait key={s} seed={s} className="h-16 w-16 ring-4 ring-peach" rounded="rounded-full" />)}
              </div>
              <h2 className="max-w-[18ch] text-4xl font-medium leading-tight md:text-5xl">Ready to meet someone at your pace?</h2>
              <div className="flex flex-wrap justify-center gap-3">
                <Button to="/#get-the-app" arrow>Get the app</Button>
                <Button to="/safety" variant="outline">Our safety promise</Button>
              </div>
            </div>
          </Reveal>
        </Container>
      </section>
    </>
  );
}
