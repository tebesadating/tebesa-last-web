import { Link } from "react-router-dom";

export function LogoMark({ size = 36, light = false }: { size?: number; light?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill={light ? "#FFF6EE" : "#F2665A"} />
      <path d="M18 30c4 10 24 10 28 0" fill="none" stroke={light ? "#F2665A" : "#FFF6EE"} strokeWidth="5" strokeLinecap="round" />
      <circle cx="24" cy="22" r="3.5" fill={light ? "#F2665A" : "#FFF6EE"} />
      <circle cx="40" cy="22" r="3.5" fill={light ? "#F2665A" : "#FFF6EE"} />
    </svg>
  );
}

export default function Logo({ light = false, onClick }: { light?: boolean; onClick?: () => void }) {
  return (
    <Link to="/" onClick={onClick} className="group flex items-center gap-2.5" aria-label="Mellow home">
      <span className="transition-transform duration-300 group-hover:rotate-[-12deg]"><LogoMark light={light} /></span>
      <span className={`font-display text-[28px] font-semibold leading-none tracking-tight ${light ? "text-cream" : "text-plum"}`}>mellow</span>
    </Link>
  );
}
