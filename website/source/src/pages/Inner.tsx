import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChatScreen, DiscoverScreen, HomeScreen, Phone, PlusScreen, ProfileScreen } from "../components/Phone";
import AuthCard from "../components/AuthCard";
import { Accordion, Plans, Reveal, Tibeb } from "../components/ui";
import { EMAIL, FAQ, LANGS, PERKS, TELEGRAM, TELEGRAM_NAME } from "../data";
import { PAGE_FAQ } from "../seo";
import { tr } from "../i18n";
import { Notes, Part, R, Related } from "./Guides";

export function Top({ title, lead, crumb, bg = "#1D1547", children }: { title: string; lead?: string; crumb?: string; bg?: string; children?: ReactNode }) {
  return (
    <section className="text-white" style={{ background: bg }}>
      <div className="wrap pt-16 pb-20 lg:pt-24 lg:pb-28">{crumb && <nav aria-label="Breadcrumb" className="mb-6 text-[16px] text-white/75"><Link to="/" className="underline underline-offset-4 hover:text-white">Tebesa</Link> <span aria-hidden>›</span> <span aria-current="page">{crumb}</span></nav>}<h1 className={`h1 ${title.length > 34 ? "max-w-[18ch]" : "max-w-[14ch]"}`}>{title}</h1>{lead && <p className="lead mt-7 text-white/85">{lead}</p>}{children}</div>
      <Tibeb height={44} base={bg} />
    </section>
  );
}

export const GetApp = ({ title = "Ready to meet someone?" }) => (
  <section className="bg-indigo text-white"><div className="wrap band flex flex-col items-start gap-8 lg:flex-row lg:items-center lg:justify-between"><h2 className="h2 max-w-[16ch]">{title}</h2><Link to="/join/" className="btn btn-gold min-h-[64px]! shrink-0 rounded-full! px-12! text-[21px]">Join now</Link></div></section>
);

export function HowItWorks() {
  const steps: [string, string, ReactNode][] = [
    ["Choose your language", "Amharic, English, Afaan Oromoo, Tigrinya, Somali or Arabic. Then sign up with your email or Telegram. We never ask for your phone number.", <HomeScreen lang={LANGS[0]} />],
    ["Tell people who you are", "Add at least one photo and a few words about yourself, what you're looking for and where you live. You'll see your profile the way others will before you finish.", <ProfileScreen />],
    ["Say yes or no", "Swipe right if you like someone and left if you don't. The score on each card shows how much you share.", <DiscoverScreen name="Yonas" age={30} place="Bahir Dar, Amhara" pct={85} look={1} />],
    ["Start talking", "If you both say yes, you match and the chat opens. Meet for buna when you're both ready.", <ChatScreen />],
  ];
  return (
    <>
      <Top title="From hello to buna in four steps" lead="It takes a few minutes to set up and it's free." />
      <div className="wrap">
        {steps.map(([t, b, s], i) => (
          <section key={t} className="band grid items-center gap-x-20 gap-y-12 lg:grid-cols-2">
            <Reveal className={i % 2 ? "lg:order-2" : ""}><p className="font-display text-[64px] font-bold leading-none text-indigo">{i + 1}</p><h2 className="h2 mt-4">{t}</h2><p className="lead mt-6 text-soft">{b}</p></Reveal>
            <Reveal delay={100} className="flex justify-center"><Phone>{s}</Phone></Reveal>
          </section>
        ))}
      </div>
      <Part title="More than a swipe" tint><Notes items={[
        ["Super like", "Want them to notice you? A super like puts a star on your card and tells them on Telegram. You get one a day, or five with Tebesa Plus."],
        ["Seen", "Two ticks under your message show that it was read. You each choose this in Privacy, and if either of you turns it off, neither of you sees it."],
        ["Online now", "A green dot shows that a match is on Tebesa right now. Turn it off in Privacy if you'd rather browse quietly."],
        ["Verified badge", "A blue check means the Tebesa team has checked the profile."],
        ["Unmatch", "Changed your mind? Unmatch, and the chat disappears for both of you. They can't message you again."],
        ["One account, three ways in", "Use the same account in Telegram, in the Android app or in your web browser."],
      ]} /></Part>
      <Part title="Questions"><Accordion items={PAGE_FAQ["/how-it-works"].map((f) => ({ ...f, group: "" }))} /></Part>
      <Related links={[R.plus, R.safety, R.habesha]} />
      <GetApp />
    </>
  );
}

export function Plus() {
  return (
    <>
      <section className="overflow-hidden bg-[#4536CF] text-white"><div className="wrap grid items-center gap-x-16 gap-y-14 pt-16 lg:grid-cols-[1.2fr_.8fr] lg:pt-20">
        <div className="lg:pb-20"><h1 className="h1">See who already likes you</h1><p className="lead mt-7 text-white/85">Tebesa Plus is for a day, a week or a month. Use it when you want it.</p><a href="#prices" className="btn btn-gold mt-9">See prices</a></div>
        <div className="flex h-[420px] justify-center lg:h-[560px]"><Phone><PlusScreen /></Phone></div>
      </div><Tibeb height={44} base="#1D1547" className="relative" /></section>
      <section className="band"><div className="wrap grid gap-x-16 gap-y-10 lg:grid-cols-[.8fr_1.2fr]">
        <h2 className="h2">What you get</h2>
        <dl>{PERKS.map(([t, b]) => <div key={t} className="grid gap-x-8 gap-y-1 border-t-2 border-ink/10 py-6 sm:grid-cols-2"><dt className="text-[20px] font-semibold leading-snug">{t}</dt><dd className="text-soft">{b}</dd></div>)}</dl>
      </div></section>
      <section id="prices" className="scroll-mt-[72px] bg-night text-white"><div className="wrap band"><h2 className="h2 mb-10">Prices</h2><Plans dark />
        <p className="mt-8 max-w-[68ch] text-white/80">Pay after you've installed the app and made an account. If Plus doesn't turn on, send us your receipt: <a className="underline underline-offset-4" href={TELEGRAM} target="_blank" rel="noopener noreferrer">{TELEGRAM_NAME}</a> · <a className="underline underline-offset-4" dir="ltr" href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
      </div></section>
      <Part title="Free or Plus?"><Notes items={[
        ["Free for everyone", "Make a profile, like people, match, chat and send one super like a day. There's no time limit."],
        ["Plus when you want it", "Pay for a day, a week or a month. It doesn't renew by itself, so nothing is charged without you."],
        ["Pay in Birr or by card", "Use telebirr in Ethiopia, Telegram Stars in the bot, or a card in US dollars from abroad."],
      ]} /></Part>
      <section className="band bg-lilac"><div className="wrap grid gap-x-16 gap-y-10 lg:grid-cols-[.8fr_1.2fr]"><h2 className="h2">About payment</h2><Accordion items={PAGE_FAQ["/plus"].map((f) => ({ ...f, group: "" }))} /></div></section>
      <Related links={[R.how, R.help, R.safety]} />
    </>
  );
}

export function Safety() {
  const tips = [
    ["Never send money", "Not for a bus ticket, a hospital bill or a package at customs. If someone you haven't met asks for money, it's a scam. Report them."],
    ["Keep codes to yourself", "Nobody from Tebesa will ask for your login code or telebirr PIN."],
    ["Have a video call first", "Five minutes is enough to know they're the person in the photos."],
    ["Meet where people are", "A busy café in the daytime. Get there and home your own way."],
    ["Tell a friend", "Share where you're going and who with. Ask them to call you halfway through."],
    ["Trust the feeling", "You don't need a reason to leave a chat, a date or a match."],
  ];
  const act = [["Block", "In a chat, tap the three dots, then Block. To undo it, go to Settings and Blocked people."], ["Report", "In a chat, tap the shield and tell us what's going on. The person won't know it was you."], ["Hide", "Turn off your online status or read receipts in Privacy. With Tebesa Plus you can use Ghost Mode."]];
  return (
    <>
      <Top crumb="Safety and privacy" title="Open heart, open eyes" lead="Most people are here for the right reasons. Here's how Tebesa keeps your dating life private, and the habits that protect you from the few who aren't." bg="#0B3F43" />
      <section className="band"><div className="wrap"><h2 className="h2 mb-10">Six habits for safer dates</h2><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{tips.map(([t, b], i) => <Reveal key={t} delay={(i % 3) * 80} className="h-full"><div className="card h-full"><h3 className="h3">{t}</h3><p className="mt-3 text-soft">{b}</p></div></Reveal>)}</div></div></section>
      <section className="bg-lilac"><div className="wrap band grid gap-x-16 gap-y-10 lg:grid-cols-[.8fr_1.2fr]"><h2 className="h2">If something goes wrong</h2>
        <div>{act.map(([t, b]) => <div key={t} className="border-t-2 border-ink/10 py-6"><h3 className="h3">{t}</h3><p className="mt-2 max-w-[60ch] text-soft">{b}</p></div>)}
          <p className="border-t-2 border-ink/10 pt-6 font-semibold">In immediate danger in Ethiopia? Call the police on 991.</p></div>
      </div></section>
      <Part title="What other people see"><Notes items={[
        ["They can see", "Your name, age, photos, bio, interests, city or region, and other details you choose to add."],
        ["They can't see", "Your Telegram username, or your messages with anyone else."],
        ["Google can't see", "Your profile, photos and chats aren't pages on this website, so they aren't in its search results."],
      ]} /><p>For everything we store and why, read our <Link to="/privacy/" className="link">privacy page</Link>.</p></Part>
      <Part title="Scams to know about" tint><Notes items={[
        ["The travel or emergency story", "They're about to visit, or someone is in hospital, and they need money right now. Real matches don't ask for money."],
        ["The fake Tebesa admin", "Someone says they work for Tebesa and asks for a code, a payment or your password. We only write from @tebesaadmin, and we never ask for codes."],
        ["The investment tip", "A new match wants to help you earn with crypto, forex or a business that can't fail. End the chat and report it."],
        ["Leaving the app too fast", "They push to move to WhatsApp or another app before you've met. Take your time: here you can block and report."],
      ]} /></Part>
      <Part title="Your privacy controls"><Notes items={[
        ["Read receipts", "Choose whether matches see when you've read their messages."],
        ["Online status", "Choose whether the green online dot shows to your matches."],
        ["Ghost Mode", "With Tebesa Plus, only people you've liked see you in Discover."],
        ["Unmatch and block", "Unmatch to end a chat for both of you. Block to stop someone from finding you at all."],
      ]} /></Part>
      <Part title="Questions" tint><Accordion items={PAGE_FAQ["/safety-and-privacy"].map((f) => ({ ...f, group: "" }))} /></Part>
      <Related links={[R.help, R.telegram, R.addis]} />
    </>
  );
}

export function About() {
  return (
    <>
      <Top crumb="About us" title="Made for the way we meet" lead="Love in Ethiopia comes with family, faith, food and at least one opinionated aunt. Most dating apps leave all of that out." />
      <section className="band"><div className="wrap grid gap-x-16 gap-y-10 lg:grid-cols-[.8fr_1.2fr]"><h2 className="h2">So we put it in</h2><div className="lead space-y-5 text-soft"><p>You can say you're Orthodox or Muslim, that you want marriage or just company, that you grew up in Jimma and live in Washington. You can say it in your own language.</p><p>And you can pay the way you already do, in Birr with telebirr.</p></div></div></section>
      <section className="bg-lilac"><div className="wrap band grid items-center gap-x-16 gap-y-10 lg:grid-cols-[.8fr_1.2fr]"><h2 className="h2">The pattern</h2><div><Tibeb height={110} className="overflow-hidden rounded-3xl" /><p className="lead mt-6 text-soft">The woven border on this site is our take on tibeb, the edge of a habesha kemis. Two threads start apart and end up as one cloth. We couldn't think of a better picture of what we do.</p></div></div></section>
      <Part title="How Tebesa makes money"><p>Tebesa is free to use. Some people pay for <Link to="/plus/" className="link">Tebesa Plus</Link>, which adds extras like seeing who already likes you.</p></Part>
      <Part title="Who it's for" tint><p>Adults aged 18 and over, in Ethiopia or anywhere Ethiopians have made a home. If you think someone younger is on Tebesa, please report them.</p><p>Not sure where to start? Read <Link to="/meet-ethiopian-singles/" className="link">how to meet Ethiopian singles</Link> or how we handle <Link to="/safety-and-privacy/" className="link">safety and privacy</Link>.</p></Part>
      <Part title="What we believe"><Notes items={[
        ["Respect first", "Reports are read by a real person on our team, and people who break the rules are suspended or banned."],
        ["Your data is yours", "We don't sell it, and you can delete your account at any time in Settings."],
        ["Your language", "Tebesa speaks Amharic, Afaan Oromoo, Tigrinya, Somali, Arabic and English."],
      ]} /></Part>
      <Part title="Where you can use Tebesa" tint><p>In Telegram with our bot, in the Android app and in any web browser. Your account is the same everywhere, so you can start on one and carry on with another.</p></Part>
      <Part title="Contact us"><p>Questions, problems or ideas? <a className="link" href={TELEGRAM} target="_blank" rel="noopener noreferrer">Message {TELEGRAM_NAME} on Telegram</a></p><p>Email: <a className="link" dir="ltr" href={`mailto:${EMAIL}`}>{EMAIL}</a></p></Part>
      <Related links={[R.how, R.ethiopian, R.habesha]} />
      <GetApp title="Come and meet someone" />
    </>
  );
}

export function Help() {
  const groups = [...new Set(FAQ.map((f) => f.group))];
  const [q, setQ] = useState("");
  const hits = FAQ.filter((f) => (tr(f.q) + tr(f.a)).toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <Top title="How can we help?"><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search questions" aria-label="Search questions" className="mt-9 h-16 w-full max-w-[560px] rounded-full bg-white px-7 text-[18px] text-ink placeholder:text-soft" /></Top>
      <section className="band"><div className="wrap max-w-[920px]!">
        {groups.map((g) => { const items = hits.filter((f) => f.group === g); return items.length > 0 && <div key={g + q} className="mb-14"><h2 className="mb-6 text-[32px]">{g}</h2><Accordion items={items} /></div>; })}
        {!hits.length && <p className="lead">Nothing found for “{q}”. Try another word, or ask us below.</p>}
        <p className="lead">Still stuck? <a className="link" href={TELEGRAM} target="_blank" rel="noopener noreferrer">Message {TELEGRAM_NAME} on Telegram</a></p><p className="lead mt-2">Email: <a className="link" dir="ltr" href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
      </div></section>
    </>
  );
}

function Legal({ title, items }: { title: string; items: [string, string][] }) {
  return (
    <>
      <Top title={title} />
      <section className="band"><div className="wrap max-w-[860px]!"><p className="mb-10 rounded-2xl bg-gold/25 px-6 py-4 font-semibold">Draft. A lawyer should review this before Tebesa launches.</p>{items.map(([t, b]) => <div key={t} className="mb-10"><h2 className="mb-3 text-[26px]">{t}</h2><p className="text-soft">{b}</p></div>)}<p>Questions? <a className="link" href={TELEGRAM} target="_blank" rel="noopener noreferrer">Message {TELEGRAM_NAME} on Telegram</a></p><p className="mt-2">Email: <a className="link" dir="ltr" href={`mailto:${EMAIL}`}>{EMAIL}</a></p></div></section>
    </>
  );
}

export const Privacy = () => <Legal title="Privacy" items={[
  ["What you give us", "Your name, birthday, gender, photos, bio, interests, relationship goal, religion, country and region, and your email or Telegram username. Religion is sensitive information. You can choose “Prefer not to say”."],
  ["What others see", "Your profile, including your age but not your birthday. People you block can't see it. We show your approximate distance, never your exact location."],
  ["Payments", "For telebirr, our team looks at the receipt you upload to confirm your payment. Telegram Stars payments are handled by Telegram."],
  ["Reports", "If you report someone, our team can see what you tell us. We don't tell the other person who reported them."],
  ["Deleting your data", "Delete your account in Settings and your profile, photos, matches and messages are removed."],
]} />;

export const Terms = () => <Legal title="Terms" items={[
  ["Who can use Tebesa", "You must be 18 or over. Have one account, and use your own name and photos."],
  ["How to behave", "Be respectful. Don't harass people, ask for money, sell things, or pretend to be someone else. We can suspend or close accounts that do."],
  ["Tebesa Plus", "telebirr and Telegram Stars payments are single payments and don't renew. Plus turns on after your payment is confirmed."],
  ["Meeting people", "We don't run background checks on members. Please read our safety tips before you meet anyone."],
  ["Leaving", "You can delete your account at any time in Settings."],
]} />;

export function Auth({ mode }: { mode: "join" | "login" }) {
  return <section className="bg-night"><div className="wrap flex justify-center py-12 lg:py-20"><AuthCard initial={mode} heading="h1" /></div></section>;
}

export function NotFound() {
  return <Top title="This page stood you up" lead="It isn't here. Let's go somewhere better."><Link to="/" className="btn btn-gold mt-9">Back to home</Link></Top>;
}
