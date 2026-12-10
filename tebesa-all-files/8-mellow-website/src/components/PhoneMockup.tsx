import Portrait from "./Portrait";
import Icon from "./Icon";

/** CSS phone with a sample profile card inside (original UI, not a screenshot). */
export default function PhoneMockup({ seed = 4, name = "Lina", age = 29, className = "" }: { seed?: number; name?: string; age?: number; className?: string }) {
  return (
    <div className={`relative w-[260px] rounded-[44px] bg-plum p-3 shadow-card sm:w-[290px] ${className}`}>
      <div className="absolute left-1/2 top-4 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-plum" />
      <div className="overflow-hidden rounded-[34px] bg-cream">
        <div className="flex items-center justify-between px-5 pb-2 pt-8 text-plum">
          <span className="font-display text-xl font-semibold">mellow</span>
          <Icon name="sparkle" size={20} className="text-coral" />
        </div>
        <div className="relative mx-3 aspect-[3/4]">
          <Portrait seed={seed} className="h-full" rounded="rounded-3xl" />
          <div className="absolute inset-x-0 bottom-0 rounded-b-3xl bg-gradient-to-t from-plum/85 to-transparent p-4 pt-14 text-cream">
            <div className="flex items-center gap-2"><span className="font-display text-2xl font-semibold">{name}, {age}</span><Icon name="shield" size={18} className="text-sage" /></div>
            <p className="text-xs text-cream/85">Sunday markets, long walks, bad puns.</p>
          </div>
        </div>
        <div className="flex items-center justify-center gap-4 py-4">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-white text-plum-soft shadow-soft"><Icon name="close" size={22} /></span>
          <span className="grid h-14 w-14 place-items-center rounded-full bg-coral text-white shadow-soft"><Icon name="heart" size={26} /></span>
          <span className="grid h-12 w-12 place-items-center rounded-full bg-white text-plum shadow-soft"><Icon name="chat" size={20} /></span>
        </div>
      </div>
    </div>
  );
}
