import Container, { Eyebrow } from "../../components/Container";
import Reveal from "../../components/Reveal";
import Icon, { type IconName } from "../../components/Icon";

const STEPS: { icon: IconName; title: string; text: string; bg: string }[] = [
  { icon: "user", title: "Tell your story", text: "Add a few photos and answer prompts that show who you are — not just what you look like.", bg: "bg-peach" },
  { icon: "sparkle", title: "Get a short daily list", text: "Each day you see a small set of people picked around your values, goals and interests.", bg: "bg-sun/60" },
  { icon: "chat", title: "Talk, then meet", text: "Start with an easy prompt, move to a quick video call, and meet when it feels right.", bg: "bg-sage/60" },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 py-20 md:py-28">
      <Container>
        <Reveal className="max-w-2xl">
          <Eyebrow>How it works</Eyebrow>
          <h2 className="mt-5 text-4xl font-medium leading-tight md:text-[56px]">Three calm steps to a real first date.</h2>
        </Reveal>
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <Reveal key={s.title} delay={i * 120}>
              <article className="group h-full rounded-[32px] border border-line bg-white p-8 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card">
                <div className="flex items-center justify-between">
                  <span className={`grid h-14 w-14 place-items-center rounded-2xl ${s.bg} transition-transform duration-300 group-hover:rotate-[-8deg]`}><Icon name={s.icon} size={26} /></span>
                  <span className="font-display text-6xl font-light text-line">0{i + 1}</span>
                </div>
                <h3 className="mt-8 text-2xl font-medium">{s.title}</h3>
                <p className="mt-3 leading-relaxed text-plum-soft">{s.text}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
