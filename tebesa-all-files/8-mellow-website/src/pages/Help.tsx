import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import Container, { Eyebrow, PageHero } from "../components/Container";
import Reveal from "../components/Reveal";
import Accordion from "../components/Accordion";
import Button from "../components/Button";
import Icon from "../components/Icon";
import { showToast } from "../components/Toaster";

type Cat = "Getting started" | "Profile" | "Matching & chat" | "Safety" | "Account";
const CATS: Cat[] = ["Getting started", "Profile", "Matching & chat", "Safety", "Account"];

const FAQ: { cat: Cat; q: string; a: string }[] = [
  { cat: "Getting started", q: "Is Mellow free?", a: "Yes. You can create a profile, get your daily list, match and chat for free. (This website is a demo — no real accounts exist.)" },
  { cat: "Getting started", q: "Who can join?", a: "Anyone aged 18 or over who agrees to our community rules." },
  { cat: "Getting started", q: "How do I create an account?", a: "Download the app, sign up with your email, then add a few photos and answer at least one prompt." },
  { cat: "Profile", q: "How many photos can I add?", a: "Between 2 and 6. Your first photo is the one people see first." },
  { cat: "Profile", q: "How do I get the verified badge?", a: "Open your profile, tap Verify and take a quick selfie copying the pose on screen. It usually takes a few minutes." },
  { cat: "Profile", q: "Can I hide my profile for a while?", a: "Yes. Turn on Pause in your settings. You'll keep your matches and chats, but won't appear to new people." },
  { cat: "Matching & chat", q: "Why do I only see a few people each day?", a: "Mellow shows a short, thoughtful list so you can give each person real attention. A new list arrives every morning." },
  { cat: "Matching & chat", q: "Who can message first?", a: "Once you match, either of you can start the conversation. Try one of the suggested openers if you're stuck." },
  { cat: "Matching & chat", q: "What happens when I unmatch someone?", a: "The chat disappears for both of you and you won't see each other again. This can't be undone." },
  { cat: "Safety", q: "How do I report someone?", a: "Open their profile or your chat, tap the menu, then Report. Choose a reason and add details if you like. They won't know it was you." },
  { cat: "Safety", q: "What does blocking do?", a: "Blocked people can't see your profile or message you. You can unblock them later from your settings." },
  { cat: "Account", q: "How do I change my email?", a: "Go to Settings → Account → Email, enter the new address and confirm the code we send you." },
  { cat: "Account", q: "How do I delete my account?", a: "Go to Settings → Account → Delete account. Deleting is permanent and removes your profile, matches and messages." },
];

export default function Help() {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<Cat | "All">("All");
  const [form, setForm] = useState({ name: "", email: "", topic: "Account", message: "" });

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQ.filter((f) => (cat === "All" || f.cat === cat) && (!q || f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)));
  }, [query, cat]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email) || form.message.trim().length < 10) {
      showToast("Please add your name, a valid email and a short message.");
      return;
    }
    setForm({ name: "", email: "", topic: "Account", message: "" });
    showToast("Demo only — your message was not sent anywhere.");
  };

  const field = "w-full rounded-2xl border border-line bg-white px-5 py-4 text-plum outline-none transition-shadow placeholder:text-plum-soft/60 focus:border-coral focus:ring-4 focus:ring-coral/15";

  return (
    <>
      <PageHero tone="lilac" eyebrow="Help centre" title={<>How can we <em className="italic text-coral">help</em>?</>}
        intro="Find quick answers about your profile, matching, safety and account — or get in touch with our support team.">
        <div className="relative mt-9 max-w-xl">
          <Icon name="search" className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-plum-soft" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search questions, e.g. verify, delete, report"
            aria-label="Search help articles" className="h-16 w-full rounded-full border border-line bg-white pl-14 pr-6 text-lg shadow-soft outline-none transition-shadow focus:border-coral focus:ring-4 focus:ring-coral/15" />
        </div>
      </PageHero>

      <section id="faq" className="scroll-mt-20 py-16 md:py-24">
        <Container className="grid gap-10 lg:grid-cols-[260px_1fr] lg:gap-14">
          <div className="min-w-0">
            <h2 className="font-sans text-sm font-bold uppercase tracking-[0.14em] text-plum-soft">Topics</h2>
            <div className="mt-4 flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible">
              {(["All", ...CATS] as const).map((c) => (
                <button key={c} onClick={() => setCat(c)} aria-pressed={cat === c}
                  className={`shrink-0 rounded-full px-5 py-2.5 text-left text-[15px] font-semibold transition-colors lg:rounded-2xl ${cat === c ? "bg-plum text-cream" : "bg-white text-plum hover:bg-sand"}`}>
                  {c}<span className="ml-2 opacity-60">{c === "All" ? FAQ.length : FAQ.filter((f) => f.cat === c).length}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="min-w-0">
            <p className="mb-5 text-sm font-semibold text-plum-soft" aria-live="polite">{results.length} {results.length === 1 ? "answer" : "answers"}{query && <> for "{query}"</>}</p>
            {results.length ? <Accordion key={cat + query} items={results.map((r) => ({ q: r.q, a: r.a }))} />
              : <div className="rounded-3xl border border-dashed border-line bg-white p-10 text-center">
                  <p className="text-lg font-semibold">No answers found.</p>
                  <p className="mt-2 text-plum-soft">Try another word, or <a href="#contact" className="font-semibold text-coral-dark underline underline-offset-4">send us a message</a>.</p>
                </div>}
          </div>
        </Container>
      </section>

      <section id="contact" className="scroll-mt-20 bg-sand/60 py-20 md:py-28">
        <Container className="grid gap-12 lg:grid-cols-2 lg:gap-20">
          <Reveal>
            <Eyebrow>Contact us</Eyebrow>
            <h2 className="mt-5 text-4xl font-medium leading-tight md:text-[56px]">Still need a hand?</h2>
            <p className="mt-5 max-w-[42ch] text-lg leading-relaxed text-plum-soft">Send us a message and a real person will get back to you, usually within a day.</p>
            <ul className="mt-8 space-y-4">
              <li className="flex items-center gap-3 font-semibold"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-white"><Icon name="mail" size={20} /></span>support@mellow.example</li>
              <li className="flex items-center gap-3 font-semibold"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-white"><Icon name="shield" size={20} /></span><Link to="/safety" className="underline-offset-4 hover:underline">Visit the safety centre</Link></li>
            </ul>
          </Reveal>
          <Reveal delay={120}>
            <form onSubmit={submit} noValidate className="space-y-4 rounded-[32px] bg-white p-6 shadow-soft md:p-10">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block"><span className="mb-2 block text-sm font-bold">Name</span>
                  <input className={field} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" /></label>
                <label className="block"><span className="mb-2 block text-sm font-bold">Email</span>
                  <input type="email" className={field} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" /></label>
              </div>
              <label className="block"><span className="mb-2 block text-sm font-bold">Topic</span>
                <select className={field} value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })}>
                  {CATS.map((c) => <option key={c}>{c}</option>)}
                </select></label>
              <label className="block"><span className="mb-2 block text-sm font-bold">Message</span>
                <textarea rows={5} className={`${field} resize-y`} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Tell us what happened…" /></label>
              <Button type="submit" arrow className="w-full sm:w-auto">Send message</Button>
              <p className="text-xs text-plum-soft">Demo form — nothing is sent or stored.</p>
            </form>
          </Reveal>
        </Container>
      </section>
    </>
  );
}
