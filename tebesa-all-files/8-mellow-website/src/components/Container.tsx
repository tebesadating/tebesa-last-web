import type { ReactNode } from "react";

export default function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1240px] px-5 sm:px-8 ${className}`}>{children}</div>;
}

export function Eyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.14em] ${light ? "bg-white/15 text-cream" : "bg-peach/70 text-coral-dark"}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${light ? "bg-sun" : "bg-coral"}`} />{children}
    </span>
  );
}

export function PageHero({ eyebrow, title, intro, children, tone = "peach" }: { eyebrow: string; title: ReactNode; intro: string; children?: ReactNode; tone?: "peach" | "sage" | "lilac" }) {
  const bg = { peach: "from-peach/80", sage: "from-sage/50", lilac: "from-lilac/60" }[tone];
  return (
    <section className={`relative overflow-hidden bg-gradient-to-b ${bg} to-cream pt-32 pb-16 md:pt-40 md:pb-24`}>
      <img src="/assets/images/blob-sun.svg" alt="" className="pointer-events-none absolute -right-40 -top-32 w-[340px] opacity-40 sm:w-[520px] animate-float-slow md:-right-24" />
      <Container className="relative">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mt-5 max-w-[16ch] text-[44px] font-medium leading-[1.02] sm:text-6xl md:text-[76px]">{title}</h1>
        <p className="mt-6 max-w-[58ch] text-lg leading-relaxed text-plum-soft md:text-xl">{intro}</p>
        {children}
      </Container>
    </section>
  );
}
