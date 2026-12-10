import Container, { Eyebrow } from "../../components/Container";
import Reveal from "../../components/Reveal";
import Portrait from "../../components/Portrait";

const STORIES = [
  { a: 14, b: 33, names: "Sara & Dawit", quote: "We both wrote 'slow mornings' in our profiles. Our first date was a two-hour breakfast.", tint: "bg-peach" },
  { a: 27, b: 45, names: "Mia & Jo", quote: "The video call took the nerves away. By the time we met, it felt like seeing an old friend.", tint: "bg-sun/50" },
  { a: 66, b: 9, names: "Leo & Amir", quote: "I liked that there was no rush. We talked for a week, then planned a picnic.", tint: "bg-lilac/60" },
];

export default function Stories() {
  return (
    <section className="py-20 md:py-28">
      <Container>
        <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <Eyebrow>Stories</Eyebrow>
            <h2 className="mt-5 text-4xl font-medium leading-tight md:text-[56px]">Slow starts, happy endings.</h2>
          </div>
          <p className="text-sm font-semibold text-plum-soft">Sample stories for this demo site.</p>
        </Reveal>
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {STORIES.map((s, i) => (
            <Reveal key={s.names} delay={i * 120}>
              <figure className="group h-full overflow-hidden rounded-[32px] bg-white shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card">
                <div className={`relative flex h-64 items-end justify-center gap-0 overflow-hidden ${s.tint} pt-8`}>
                  <Portrait seed={s.a} className="h-56 w-40 -rotate-6 translate-x-4 shadow-card transition-transform duration-500 group-hover:-rotate-10" rounded="rounded-t-[28px] rounded-b-none" />
                  <Portrait seed={s.b} className="h-56 w-40 rotate-6 -translate-x-4 shadow-card transition-transform duration-500 group-hover:rotate-10" rounded="rounded-t-[28px] rounded-b-none" />
                </div>
                <blockquote className="p-7">
                  <p className="font-display text-xl leading-snug">"{s.quote}"</p>
                  <figcaption className="mt-5 text-sm font-bold uppercase tracking-widest text-coral-dark">{s.names}</figcaption>
                </blockquote>
              </figure>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
