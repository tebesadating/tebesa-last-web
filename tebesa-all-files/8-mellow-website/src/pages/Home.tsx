import Hero from "../sections/home/Hero";
import Marquee from "../sections/home/Marquee";
import HowItWorks from "../sections/home/HowItWorks";
import Features from "../sections/home/Features";
import Stories from "../sections/home/Stories";
import SafetyBanner from "../sections/home/SafetyBanner";
import AppPromo from "../sections/home/AppPromo";

export default function Home() {
  return (
    <>
      <Hero />
      <Marquee />
      <HowItWorks />
      <Features />
      <Stories />
      <SafetyBanner />
      <AppPromo />
    </>
  );
}
