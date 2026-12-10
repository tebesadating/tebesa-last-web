import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import Icon from "./Icon";
import { showToast } from "./Toaster";

type Variant = "primary" | "dark" | "outline" | "light" | "ghost";
const STYLES: Record<Variant, string> = {
  primary: "bg-coral text-white hover:bg-coral-dark shadow-[0_10px_24px_-10px_rgba(242,102,90,.8)]",
  dark: "bg-plum text-cream hover:bg-[#3b2550]",
  outline: "border-2 border-plum text-plum hover:bg-plum hover:text-cream",
  light: "bg-cream text-plum hover:bg-white",
  ghost: "text-plum hover:bg-plum/5",
};
const BASE = "group inline-flex items-center justify-center gap-2 rounded-full px-6 h-13 text-[15px] font-bold transition-all duration-200 active:scale-[.97] hover:-translate-y-0.5 whitespace-nowrap";

export default function Button({ to, href, onClick, variant = "primary", arrow, children, className = "", type = "button" }:
  { to?: string; href?: string; onClick?: () => void; variant?: Variant; arrow?: boolean; children: ReactNode; className?: string; type?: "button" | "submit" }) {
  const cls = `${BASE} ${STYLES[variant]} ${className}`;
  const inner = <>{children}{arrow && <Icon name="arrow" size={18} className="transition-transform group-hover:translate-x-1" />}</>;
  if (to) return <Link to={to} className={cls}>{inner}</Link>;
  if (href) return <a href={href} className={cls}>{inner}</a>;
  return <button type={type} onClick={onClick} className={cls}>{inner}</button>;
}

/** Demo download buttons — not connected to any store. */
export function AppButtons({ light = false }: { light?: boolean }) {
  const demo = () => showToast("Demo only — app downloads aren't connected yet.");
  const cls = `flex items-center gap-3 rounded-2xl px-5 py-3 text-left transition-transform hover:-translate-y-0.5 ${light ? "bg-cream text-plum" : "bg-plum text-cream"}`;
  return (
    <div className="flex flex-wrap gap-3">
      {["iPhone", "Android"].map((p) => (
        <button key={p} onClick={demo} className={cls}>
          <Icon name="download" size={24} />
          <span className="leading-tight"><span className="block text-[11px] font-semibold uppercase tracking-wider opacity-70">Download for</span><span className="text-base font-bold">{p}</span></span>
        </button>
      ))}
    </div>
  );
}
