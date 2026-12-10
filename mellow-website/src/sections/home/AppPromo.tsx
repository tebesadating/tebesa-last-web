import Container, { Eyebrow } from "../../components/Container";
import { AppButtons } from "../../components/Button";
import PhoneMockup from "../../components/PhoneMockup";
import Reveal from "../../components/Reveal";

export default function AppPromo() {
  return (
    <section id="get-the-app" className="scroll-mt-16 py-20 md:py-28">
      <Container>
        <div className="relative overflow-hidden rounded-[40px] bg-gradient-to-br from-sun via-[#FFB27A] to-coral px-6 pt-14 sm:px-12 md:rounded-[56px] lg:grid lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-10 lg:px-16 lg:pt-0">
          <Reveal className="relative z-10 lg:py-20">
            <Eyebrow light>Get the app</Eyebrow>
            <h2 className="mt-5 text-4xl font-medium leading-tight text-plum md:text-6xl">Your next good conversation is in your pocket.</h2>
            <p className="mt-5 max-w-[42ch] text-lg leading-relaxed text-plum/80">Download Mellow, build your profile in a few minutes and meet people who want the same things you do.</p>
            <div className="mt-9"><AppButtons /></div>
          </Reveal>
          <Reveal delay={150} className="relative mt-14 flex justify-center lg:mt-0 lg:pt-16">
            <div className="absolute bottom-0 h-72 w-72 rounded-full bg-white/30 blur-2xl" />
            <PhoneMockup className="relative translate-y-10 rotate-[-4deg] transition-transform duration-500 hover:rotate-0" />
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
