import Container, { Eyebrow, PageHero } from "../components/Container";
import Reveal from "../components/Reveal";
import Button from "../components/Button";
import Accordion from "../components/Accordion";
import Portrait from "../components/Portrait";
import Icon, { type IconName } from "../components/Icon";

const TOOLS: { icon: IconName; title: string; text: string }[] = [
  { icon: "shield", title: "Photo verification", text: "Take a quick selfie to prove your photos are really you. Verified profiles show a badge." },
  { icon: "flag", title: "Block & report", text: "Block or report anyone from their profile or your chat, in one tap. They won't be told who reported them." },
  { icon: "video", title: "Video calls first", text: "Talk face to face inside the app before you meet, without sharing your phone number." },
  { icon: "lock", title: "Privacy controls", text: "Choose who can see you, hide your distance, and turn read receipts on or off." },
  { icon: "eye", title: "Message filters", text: "Messages that may be unkind are blurred until you choose to read them." },
  { icon: "user", title: "Real people reviewing", text: "Our safety team reviews reports and removes people who break the community rules." },
];

const TIPS = [
  { q: "Keep the chat in the app at first", a: "Take your time before sharing your phone number, social accounts or address. The app keeps your details private until you're ready." },
  { q: "Meet in a public place", a: "Pick a busy café, park or restaurant for the first few dates. Avoid meeting at home or somewhere isolated." },
  { q: "Tell a friend your plans", a: "Let someone you trust know where you're going, who you're meeting and when you expect to be back." },
  { q: "Plan your own way home", a: "Arrange your own transport so you can leave whenever you want." },
  { q: "Never send money", a: "No matter the story, never send money or financial details to someone you met online. Report anyone who asks." },
  { q: "Trust your instincts", a: "If something feels off, you can end the date, unmatch or report. You never owe anyone your time." },
];

export default function Safety() {
  return (
    <>
      <PageHero tone="sage" eyebrow="Safety centre" title={<>Date with <em className="italic text-coral">confidence</em>.</>}
        intro="Your safety comes first, online and in person. Here's how Mellow helps protect you — and some simple tips for every stage of dating.">
        <div className="mt-9 flex flex-wrap gap-3">
          <Button href="#tools" arrow>Our safety tools</Button>
          <Button href="#tips" variant="outline">Dating tips</Button>
        </div>
      </PageHero>

      <section id="tools" className="scroll-mt-20 py-16 md:py-24">
        <Container>
          <Reveal className="max-w-2xl">
            <Eyebrow>Safety tools</Eyebrow>
            <h2 className="mt-5 text-4xl font-medium leading-tight md:text-[56px]">Protection built into every match.</h2>
          </Reveal>
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {TOOLS.map((t, i) => (
              <Reveal key={t.title} delay={(i % 3) * 100}>
                <article className="group h-full rounded-[32px] border border-line bg-white p-8 transition-all duration-300 hover:-translate-y-1.5 hover:border-transparent hover:shadow-card">
                  <span className="grid h-14 w-14 place-items-center rounded-2xl bg-plum text-cream transition-colors duration-300 group-hover:bg-coral"><Icon name={t.icon} size={26} /></span>
                  <h3 className="mt-7 text-2xl font-medium">{t.title}</h3>
                  <p className="mt-3 leading-relaxed text-plum-soft">{t.text}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section id="tips" className="scroll-mt-20 bg-sand/60 py-20 md:py-28">
        <Container className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <Reveal>
            <Eyebrow>Dating tips</Eyebrow>
            <h2 className="mt-5 text-4xl font-medium leading-tight md:text-[56px]">Simple habits for safer dates.</h2>
            <p className="mt-5 max-w-[40ch] text-lg leading-relaxed text-plum-soft">These tips help whether it's your first date or your fiftieth.</p>
            <div className="mt-10 hidden max-w-[320px] lg:block"><Portrait seed={90} className="aspect-[4/5] -rotate-3 shadow-card" label="Illustrated person" /></div>
          </Reveal>
          <Reveal delay={120}><Accordion items={TIPS} defaultOpen={0} /></Reveal>
        </Container>
      </section>

      <section className="py-20 md:py-28">
        <Container>
          <Reveal>
            <div className="grid gap-8 rounded-[40px] border-2 border-coral/30 bg-white p-8 md:grid-cols-[auto_1fr_auto] md:items-center md:p-12">
              <span className="grid h-16 w-16 place-items-center rounded-2xl bg-coral/15 text-coral-dark"><Icon name="alert" size={30} /></span>
              <div>
                <h2 className="text-3xl font-medium">Need help right now?</h2>
                <p className="mt-2 max-w-[60ch] leading-relaxed text-plum-soft">If you are in immediate danger, contact your local emergency services first. For anything that happened on Mellow, report it in the app or contact our support team.</p>
              </div>
              <Button to="/help#contact" variant="dark" arrow>Contact support</Button>
            </div>
          </Reveal>
        </Container>
      </section>
    </>
  );
}
