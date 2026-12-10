import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import Logo from "./Logo";
import Icon from "./Icon";
import Button from "./Button";

const LINKS = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/safety", label: "Safety" },
  { to: "/help", label: "Help" },
];

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${scrolled ? "bg-cream/90 shadow-[0_1px_0_#EADBCD] backdrop-blur-md" : "bg-transparent"}`}>
      <div className={`mx-auto flex max-w-[1240px] items-center justify-between px-5 transition-all duration-300 sm:px-8 ${scrolled ? "h-16" : "h-20"}`}>
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end
              className={({ isActive }) => `relative rounded-full px-4 py-2 text-[15px] font-semibold transition-colors hover:bg-plum/5 ${isActive ? "text-coral-dark" : "text-plum"}`}>
              {({ isActive }) => <>{l.label}<span className={`absolute inset-x-4 -bottom-0.5 h-0.5 origin-left rounded bg-coral transition-transform duration-300 ${isActive ? "scale-x-100" : "scale-x-0"}`} /></>}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Button to="/#get-the-app" className="!h-11 !px-5 text-sm max-sm:!hidden">Get the app</Button>
          <button onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}
            className="grid h-11 w-11 place-items-center rounded-full text-plum hover:bg-plum/5 md:hidden"><Icon name="menu" /></button>
        </div>
      </div>

      {/* mobile menu */}
      <div className={`fixed inset-0 z-50 md:hidden ${open ? "pointer-events-auto" : "pointer-events-none"}`} aria-hidden={!open}>
        <div onClick={() => setOpen(false)} className={`absolute inset-0 bg-plum/40 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`} />
        <div role="dialog" aria-modal="true" aria-label="Menu"
          className={`absolute inset-y-0 right-0 flex w-full max-w-[420px] flex-col bg-coral px-6 pb-8 pt-5 text-cream transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] ${open ? "translate-x-0" : "translate-x-full"}`}>
          <div className="flex items-center justify-between">
            <Logo light onClick={() => setOpen(false)} />
            <button onClick={() => setOpen(false)} aria-label="Close menu" className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/15"><Icon name="close" /></button>
          </div>
          <nav aria-label="Mobile" className="mt-12 flex flex-col">
            {LINKS.map((l, i) => (
              <NavLink key={l.to} to={l.to} end tabIndex={open ? 0 : -1}
                style={{ transitionDelay: open ? `${120 + i * 60}ms` : "0ms" }}
                className={({ isActive }) => `border-b border-white/20 py-4 font-display text-4xl transition-all duration-500 ${open ? "translate-x-0 opacity-100" : "translate-x-8 opacity-0"} ${isActive ? "text-plum" : ""}`}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-auto">
            <Button to="/#get-the-app" variant="dark" className="w-full">Get the app</Button>
          </div>
        </div>
      </div>
    </header>
  );
}
