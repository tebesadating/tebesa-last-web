import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import Logo from "./Logo";
import Container from "./Container";
import Icon from "./Icon";
import { showToast } from "./Toaster";

const COLUMNS = [
  { title: "Mellow", links: [["About us", "/about"], ["Our values", "/about#values"], ["How it works", "/#how-it-works"]] },
  { title: "Safety", links: [["Safety centre", "/safety"], ["Dating tips", "/safety#tips"], ["Report a problem", "/help#contact"]] },
  { title: "Support", links: [["Help & FAQ", "/help"], ["Account questions", "/help#faq"], ["Contact us", "/help#contact"]] },
];

export default function Footer() {
  const [email, setEmail] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { showToast("Please enter a valid email address."); return; }
    setEmail("");
    showToast("Demo only — thanks! No email was sent.");
  };
  return (
    <footer className="bg-plum text-cream">
      <Container className="grid gap-12 py-16 md:grid-cols-[1.3fr_2fr] md:py-20">
        <div>
          <Logo light />
          <p className="mt-5 max-w-sm text-cream/70">A calmer way to meet people. Real profiles, kind conversations, and safety built into every step.</p>
          <form onSubmit={submit} className="mt-8 max-w-sm">
            <label htmlFor="news" className="text-sm font-bold">Get dating tips by email</label>
            <div className="mt-3 flex rounded-full bg-white/10 p-1.5 focus-within:ring-2 focus-within:ring-coral">
              <input id="news" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com"
                className="min-w-0 flex-1 bg-transparent px-4 text-cream placeholder:text-cream/50 outline-none" />
              <button className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-coral text-white transition-colors hover:bg-coral-dark" aria-label="Subscribe"><Icon name="arrow" size={20} /></button>
            </div>
          </form>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {COLUMNS.map((c) => (
            <div key={c.title}>
              <h3 className="font-sans text-sm font-bold uppercase tracking-[0.14em] text-sun">{c.title}</h3>
              <ul className="mt-4 space-y-3">
                {c.links.map(([label, to]) => (
                  <li key={label}><Link to={to} className="text-cream/80 transition-colors hover:text-white hover:underline underline-offset-4">{label}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Container>
      <div className="border-t border-white/10">
        <Container className="flex flex-col gap-3 py-6 text-sm text-cream/60 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} Mellow. A demo website — not a real service.</span>
          <span>Made with care · All illustrations are original</span>
        </Container>
      </div>
    </footer>
  );
}
