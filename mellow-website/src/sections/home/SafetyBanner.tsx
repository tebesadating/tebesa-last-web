import Button from "../../components/Button";
import Container, { Eyebrow } from "../../components/Container";
import Reveal from "../../components/Reveal";
import Icon, { type IconName } from "../../components/Icon";

const ITEMS: [IconName, string][] = [["shield", "Photo verification"], ["flag", "Block & report in one tap"], ["lock", "Private by default"], ["video", "Video before you meet"]];

export default function SafetyBanner() {
  return (
    <section className="px-3 sm:px-5">
      <Reveal>
        <div className="relative mx-auto max-w-[1400px] overflow-hidden rounded-[40px] bg-plum py-16 text-cream md:rounded-[56px] md:py-24">
          <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-coral/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-sun/20 blur-3xl" />
          <Container className="relative grid items-center gap-12 lg:grid-cols-2">
            <div>
              <Eyebrow light>Safety, built in</Eyebrow>
              <h2 className="mt-5 text-4xl font-medium leading-tight md:text-[56px]">Feel safe at every step.</h2>
              <p className="mt-5 max-w-[46ch] text-lg leading-relaxed text-cream/75">From the first match to the first date, our tools and team are here to help you date with confidence.</p>
              <Button to="/safety" variant="light" arrow className="mt-9">Visit the safety centre</Button>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2">
              {ITEMS.map(([icon, text], i) => (
                <li key={text} style={{ transitionDelay: `${i * 80}ms` }} className="flex items-center gap-4 rounded-3xl bg-white/[.07] p-5 ring-1 ring-white/10 transition-colors hover:bg-white/[.12]">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-coral text-white"><Icon name={icon} /></span>
                  <span className="font-semibold">{text}</span>
                </li>
              ))}
            </ul>
          </Container>
        </div>
      </Reveal>
    </section>
  );
}
