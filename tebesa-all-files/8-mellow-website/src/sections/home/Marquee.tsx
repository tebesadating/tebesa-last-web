const WORDS = ["Slow dating", "Verified profiles", "Real conversations", "Kindness first", "Video before you meet", "Your pace, always"];

export default function Marquee() {
  const row = [...WORDS, ...WORDS];
  return (
    <div className="overflow-hidden border-y border-plum/10 bg-coral py-5 text-cream" aria-label={WORDS.join(", ")}>
      <div className="flex w-max animate-marquee gap-10 hover:[animation-play-state:paused]" aria-hidden="true">
        {[...row, ...row].map((w, i) => (
          <span key={i} className="flex items-center gap-10 font-display text-2xl italic md:text-3xl">{w}<span className="text-sun not-italic">✦</span></span>
        ))}
      </div>
    </div>
  );
}
