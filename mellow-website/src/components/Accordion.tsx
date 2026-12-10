import { useId, useState, type ReactNode } from "react";
import Icon from "./Icon";

export type QA = { q: string; a: ReactNode };

export default function Accordion({ items, defaultOpen = -1 }: { items: QA[]; defaultOpen?: number }) {
  const [open, setOpen] = useState(defaultOpen);
  const base = useId();
  return (
    <div className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-white">
      {items.map((it, i) => {
        const isOpen = open === i, id = `${base}-${i}`;
        return (
          <div key={it.q}>
            <h3 className="font-sans">
              <button onClick={() => setOpen(isOpen ? -1 : i)} aria-expanded={isOpen} aria-controls={id}
                className="flex w-full items-center justify-between gap-6 px-6 py-5 text-left text-[17px] font-bold transition-colors hover:bg-cream md:px-8">
                {it.q}
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full transition-all duration-300 ${isOpen ? "rotate-45 bg-coral text-white" : "bg-sand text-plum"}`}><Icon name="plus" size={18} /></span>
              </button>
            </h3>
            <div id={id} role="region" className={`grid transition-all duration-300 ease-out ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
              <div className="overflow-hidden"><div className="px-6 pb-6 leading-relaxed text-plum-soft md:px-8">{it.a}</div></div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
