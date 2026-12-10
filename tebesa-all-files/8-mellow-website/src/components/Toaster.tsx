import { useEffect, useState } from "react";

/** Tiny toast system: call showToast("text") from anywhere. Used for demo-only actions. */
export function showToast(message: string) {
  window.dispatchEvent(new CustomEvent("mellow-toast", { detail: message }));
}

export default function Toaster() {
  const [items, setItems] = useState<{ id: number; text: string }[]>([]);
  useEffect(() => {
    const onToast = (e: Event) => {
      const id = Date.now() + Math.random();
      setItems((list) => [...list, { id, text: (e as CustomEvent<string>).detail }]);
      setTimeout(() => setItems((list) => list.filter((x) => x.id !== id)), 3200);
    };
    window.addEventListener("mellow-toast", onToast);
    return () => window.removeEventListener("mellow-toast", onToast);
  }, []);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-[90] flex flex-col items-center gap-2 px-4">
      {items.map((t) => (
        <div key={t.id} className="animate-pop rounded-full bg-plum px-5 py-3 text-center text-sm font-semibold text-cream shadow-card">{t.text}</div>
      ))}
    </div>
  );
}
