import { useId } from "react";

/**
 * Original illustrated portrait, generated from a number (no photos).
 * Different seeds give different skin tones, hair, clothes and backgrounds.
 */
const SKIN = ["#F3CDB0", "#E2AE87", "#C08660", "#94603F", "#6A4129", "#4A2D1D"];
const HAIR = ["#22160F", "#4E3020", "#A8743F", "#1B1A22", "#7B2F20", "#D9B26A"];
const BG: [string, string][] = [["#FFE3D1", "#F59A82"], ["#FFF0CC", "#FFC66E"], ["#DDEEDF", "#9CC5A1"], ["#ECE2F5", "#B89AD6"], ["#FFE1E4", "#F28C9A"], ["#DCE9F5", "#8DB3D9"]];
const CLOTH = ["#2A1838", "#F2665A", "#FFF6EE", "#3E7C5A", "#F2A541", "#4F64B0", "#B35C8A"];

export default function Portrait({ seed, className = "", label, rounded = "rounded-[28px]" }: { seed: number; className?: string; label?: string; rounded?: string }) {
  const uid = useId().replace(/:/g, "");
  const rnd = (n: number) => { const x = Math.sin(seed * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };
  const pick = <T,>(arr: T[], n: number) => arr[Math.floor(rnd(n) * arr.length)];
  const skin = pick(SKIN, 1), hair = pick(HAIR, 2), [bg1, bg2] = pick(BG, 3), cloth = pick(CLOTH, 4);
  const style = Math.floor(rnd(5) * 4); // 0 short, 1 long, 2 bun, 3 curly
  const glasses = rnd(6) > 0.72, earrings = rnd(7) > 0.6, cx = 150 + (rnd(8) - 0.5) * 18;
  return (
    <div className={`relative overflow-hidden ${rounded} ${className}`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" className="block h-full w-full">
        <defs>
          <linearGradient id={`bg${uid}`} x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stopColor={bg1} /><stop offset="1" stopColor={bg2} /></linearGradient>
        </defs>
        <rect width="300" height="400" fill={`url(#bg${uid})`} />
        <circle cx={60 + rnd(9) * 180} cy={70 + rnd(10) * 40} r={90 + rnd(11) * 40} fill="#fff" opacity="0.22" />
        <circle cx={260} cy={300} r={70} fill="#000" opacity="0.05" />
        {style === 1 && <rect x={cx - 66} y={135} width={132} height={170} rx={60} fill={hair} />}
        {/* body */}
        <path d={`M${cx - 120} 410 C ${cx - 110} 318, ${cx - 60} 290, ${cx} 290 C ${cx + 60} 290, ${cx + 110} 318, ${cx + 120} 410 Z`} fill={cloth} />
        <path d={`M${cx - 24} 292 Q ${cx} 318 ${cx + 24} 292`} fill="none" stroke="#000" strokeOpacity="0.12" strokeWidth="6" strokeLinecap="round" />
        <rect x={cx - 20} y={238} width={40} height={58} rx={16} fill={skin} />
        {/* head */}
        <ellipse cx={cx} cy={200} rx={54} ry={62} fill={skin} />
        <ellipse cx={cx - 54} cy={206} rx={9} ry={13} fill={skin} />
        <ellipse cx={cx + 54} cy={206} rx={9} ry={13} fill={skin} />
        {earrings && <><circle cx={cx - 55} cy={224} r={4} fill="#FFC66E" /><circle cx={cx + 55} cy={224} r={4} fill="#FFC66E" /></>}
        {/* hair */}
        {style === 3
          ? [[-46, 160], [-26, 142], [0, 136], [26, 142], [46, 160], [-56, 184], [56, 184]].map(([dx, y], i) => <circle key={i} cx={cx + dx} cy={y} r={24} fill={hair} />)
          : <path d={`M${cx - 58} 196 C ${cx - 62} 140, ${cx - 20} 126, ${cx} 128 C ${cx + 36} 126, ${cx + 64} 148, ${cx + 58} 196 C ${cx + 40} 170, ${cx - 10} 168, ${cx - 58} 196 Z`} fill={hair} />}
        {style === 2 && <circle cx={cx + 6} cy={118} r={26} fill={hair} />}
        {/* face */}
        <ellipse cx={cx - 20} cy={206} rx={5} ry={6} fill="#2A1838" />
        <ellipse cx={cx + 20} cy={206} rx={5} ry={6} fill="#2A1838" />
        <ellipse cx={cx - 32} cy={226} rx={10} ry={6} fill="#F2665A" opacity="0.28" />
        <ellipse cx={cx + 32} cy={226} rx={10} ry={6} fill="#F2665A" opacity="0.28" />
        <path d={`M${cx - 16} 228 Q ${cx} 244 ${cx + 16} 228`} fill="none" stroke="#2A1838" strokeWidth="4.5" strokeLinecap="round" />
        {glasses && <g fill="none" stroke="#2A1838" strokeWidth="4"><circle cx={cx - 20} cy={206} r={15} /><circle cx={cx + 20} cy={206} r={15} /><path d={`M${cx - 5} 205h10`} /></g>}
      </svg>
    </div>
  );
}
