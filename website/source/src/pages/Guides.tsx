import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Accordion } from "../components/ui";
import { PAGE_FAQ } from "../seo";
import { BOT, BOT_NAME, CITIES } from "../data";
import { GetApp, Top } from "./Inner";

const L = ({ to, children }: { to: string; children: ReactNode }) => <Link to={to} className="link">{children}</Link>;

/** Heading on the left, text on the right, like the rest of the site. Every second one is tinted. */
export function Part({ title, tint, children }: { title: string; tint?: boolean; children: ReactNode }) {
  return (
    <section className={tint ? "bg-lilac" : ""}>
      <div className="wrap grid gap-x-16 gap-y-8 py-[clamp(56px,7vw,104px)] lg:grid-cols-[.8fr_1.2fr]">
        <h2 className="text-[clamp(30px,3.6vw,48px)]">{title}</h2>
        <div className="min-w-0 max-w-[68ch] space-y-5 text-[clamp(17px,1.3vw,19px)] text-soft">{children}</div>
      </div>
    </section>
  );
}

/** Short titled notes, one under another. */
export const Notes = ({ items }: { items: [string, ReactNode][] }) => (
  <div>{items.map(([t, b]) => <div key={t} className="border-t-2 border-ink/10 py-5"><h3 className="h3 text-ink">{t}</h3><p className="mt-1.5">{b}</p></div>)}</div>
);
const List = ({ items }: { items: ReactNode[] }) => <ul className="list-disc space-y-2.5 pl-6 marker:text-indigo">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>;
const Questions = ({ path, tint }: { path: string; tint?: boolean }) => <Part title="Questions" tint={tint}><Accordion items={PAGE_FAQ[path].map((f) => ({ ...f, group: "" }))} /></Part>;

/** Two big buttons that take people to the Join / Log in box on the homepage. */
export const HomeButtons = ({ telegram }: { telegram?: boolean }) => (
  <div className="mt-9 flex flex-wrap gap-3">
    <Link to="/#join" className="btn btn-gold min-h-[60px]! rounded-full! px-10! text-[19px]">Join free</Link>
    <Link to="/#login" className="btn btn-line min-h-[60px]! rounded-full! border-white! px-10! text-[19px] text-white!">Log in</Link>
    {telegram && <a href={BOT} target="_blank" rel="noopener noreferrer" className="btn btn-line min-h-[60px]! rounded-full! border-white! px-10! text-[19px] text-white!">Open in Telegram</a>}
  </div>
);
/** "Keep reading": links to related pages, so every page is reachable from several others. */
export const Related = ({ links }: { links: [string, string][] }) => (
  <section className="bg-lilac"><div className="wrap band"><h2 className="h2 mb-8">Keep reading</h2>
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{links.map(([to, t]) => <li key={to}><Link to={to} className="card block h-full text-[20px] font-semibold text-ink hover:text-indigo">{t} <span aria-hidden className="inline-block rtl:-scale-x-100">→</span></Link></li>)}</ul>
  </div></section>
);
export const R = {
  how: ["/how-it-works/", "How Tebesa works"], plus: ["/plus/", "Tebesa Plus"], safety: ["/safety-and-privacy/", "Safety and privacy"],
  habesha: ["/habesha-dating/", "Habesha dating"], telegram: ["/habesha-telegram-dating/", "Habesha dating on Telegram"],
  ethiopian: ["/ethiopian-dating/", "Ethiopian dating"], singles: ["/meet-ethiopian-singles/", "Meet Ethiopian singles"],
  addis: ["/dating-in-addis-ababa/", "Dating in Addis Ababa"], help: ["/help/", "Help and questions"], about: ["/about-us/", "About Tebesa"],
} as Record<string, [string, string]>;
const HomeCta = ({ title, telegram }: { title: string; telegram?: boolean }) => (
  <section className="bg-indigo text-white"><div className="wrap band"><h2 className="h2 max-w-[18ch]">{title}</h2><HomeButtons telegram={telegram} /></div></section>
);

export function HabeshaDating() {
  return (
    <>
      <Top crumb="Habesha dating" title="Habesha dating app" lead="Tebesa is a free dating app for Habesha singles, in Ethiopia and around the world. Use it on Telegram, on Android or in your browser." bg="#0B3F43"><HomeButtons /></Top>
      <Part title="What is Habesha dating?">
        <p>Habesha is a name many people from the Ethiopian highlands use for themselves. Habesha dating means meeting someone who understands your food, your holidays, your languages and often your faith, wherever you live.</p>
        <p>Tebesa was made for that. You can use it in Amharic, Afaan Oromo, Tigrinya, Somali, Arabic or English.</p>
      </Part>
      <Part title="Why Habesha singles use Tebesa" tint>
        <Notes items={[
          ["Free to match and chat", "Making a profile, matching and chatting cost nothing. Tebesa Plus adds extras, paid in Birr with telebirr."],
          ["Works in Telegram", "No download needed. Open the Tebesa bot in Telegram and start."],
          ["Your faith, your choice", "See people of any religion, or only the ones that matter to you."],
          ["Private by default", "Your Telegram username isn't shown to other members, and you can block or report anyone."],
        ]} />
      </Part>
      <Part title="At home or abroad">
        <p>Look for people in one region, in all of Ethiopia, or anywhere in the world. Habesha singles in Addis Ababa, Washington, London and Dubai can all find each other.</p>
        <p><L to="/ethiopian-dating/">Read about Ethiopian dating customs</L></p>
      </Part>
      <Part title="How to start" tint>
        <List items={["Join with your email or with Telegram", "Add a clear photo and a few lines about you", "Choose who you'd like to meet", "Like people. When they like you back, your chat opens."]} />
        <p><L to="/how-it-works/">See how Tebesa works, step by step</L></p>
      </Part>
      <Questions path="/habesha-dating" />
      <Related links={[R.telegram, R.singles, R.how]} />
      <HomeCta title="Meet Habesha singles today" />
    </>
  );
}

export function HabeshaTelegramDating() {
  return (
    <>
      <Top crumb="Habesha Telegram dating" title="Habesha dating on Telegram" lead="No app to install. Tebesa works inside Telegram, so you can meet Habesha singles in the app you already use every day." bg="#16658F"><HomeButtons telegram /></Top>
      <Part title="Why date on Telegram?">
        <p>Telegram is already on most phones in Ethiopia. Tebesa runs inside it, so there's nothing extra to download and nothing new to learn.</p>
        <p>Official bot: <a href={BOT} target="_blank" rel="noopener noreferrer" className="link" dir="ltr">{BOT_NAME}</a></p>
        <p>Be careful of copies with similar names.</p>
      </Part>
      <Part title="Better than dating groups" tint>
        <p>Many Telegram dating groups and channels are open to anyone. Strangers can save your photos, and there's often no one to report them to.</p>
        <Notes items={[
          ["Your profile isn't posted in a group", "People see it one at a time inside Tebesa, not in a public chat."],
          ["Chats start with a match", "When you both like each other, your chat opens."],
          ["Block and report", "Open the chat, tap the three dots and choose Block or Report."],
        ]} />
      </Part>
      <Part title="How it works">
        <List items={["Open the Tebesa bot in Telegram and tap Start", "Choose your language", "Add your photos and say who you'd like to meet", "Like people. When they like you back, you can chat."]} />
      </Part>
      <Part title="Your Telegram stays private" tint>
        <p>Your Telegram username isn't shown to other members. Don't write it in your bio if you want to keep it private.</p>
        <p><L to="/safety-and-privacy/">Read more about safety and privacy</L></p>
      </Part>
      <Part title="Prefer an app or a computer?">
        <p>Tebesa is also an Android app, and you can use it in your browser. You can sign in with Telegram there too.</p>
        <p><L to="/habesha-dating/">Read about Habesha dating on Tebesa</L></p>
      </Part>
      <Questions path="/habesha-telegram-dating" tint />
      <Related links={[R.habesha, R.safety, R.how]} />
      <HomeCta title="Start dating on Telegram" telegram />
    </>
  );
}

export function EthiopianDating() {
  return (
    <>
      <Top crumb="Ethiopian dating" title="Ethiopian dating: customs, family and first dates" lead="Dating in Ethiopia has its own rhythm. Here's what to expect, whether you grew up here, left years ago, or are meeting an Ethiopian for the first time." />
      <Part title="How couples meet">
        <p>Plenty of couples still meet the old way: through friends, cousins, neighbours, university, work, weddings, or their church or mosque. Being introduced by someone both families trust counts for a lot.</p>
        <p>Online dating in Ethiopia adds to that. It helps when your circle is small, when you've moved to a new city, or when you live abroad. Tebesa is an Ethiopian dating site, an Android app and a Telegram dating bot, so you can use whichever you like.</p>
      </Part>
      <Part title="Family, faith and language" tint>
        <p>No two people are the same, and a couple in Addis Ababa may live very differently from one in a small town. These things come up often, so talk about them early.</p>
        <Notes items={[
          ["Family", "Families can have a strong say. Someone may not mention you at home until things are serious. It's usually respect, not shame."],
          ["Faith", "Ethiopia is mostly Orthodox Christian, Muslim and Protestant. For some people sharing a faith is essential, and for others it isn't. Ask."],
          ["Language", "Amharic is widely spoken, along with Afaan Oromo, Tigrinya, Somali and many more. A few words in someone's first language go a long way."],
          ["Marriage", "Traditionally the man's side sends elders, called shimagile, to ask the woman's family. Many couples still do it, even after years together."],
        ]} />
      </Part>
      <Part title="Before your first date">
        <Notes items={[
          ["Check the clock", "Ethiopian time counts from sunrise, so “2 o'clock” can mean 8 in the morning. Ask “morning or evening?”"],
          ["Ask about fasting", "Many Orthodox Christians avoid meat and dairy on most Wednesdays and Fridays and for long periods before Easter. Muslims fast from dawn to sunset in Ramadan."],
          ["Stay for the coffee", "A coffee ceremony takes time and usually has three rounds. Leaving after the first can feel rude."],
          ["Say yes to gursha", "Feeding someone a bite of injera by hand is a sign of affection."],
          ["Talk about the bill", "The person who invited often pays, but it's fine to offer."],
        ]} />
        <p>Meeting in the capital? Read our guide to <L to="/dating-in-addis-ababa/">dating in Addis Ababa</L>.</p>
      </Part>
      <Part title="Good days to send a message" tint>
        <p>Ethiopia has its own calendar with 13 months, so holidays fall on different days from other countries.</p>
        <List items={["Enkutatash, the Ethiopian New Year, in September", "Meskel, the finding of the True Cross, in late September", "Genna, Ethiopian Christmas, on 7 January", "Timkat, Ethiopian Epiphany, around 19 January, long known as a time when young people meet", "Fasika, Ethiopian Easter, and both Eid holidays, whose dates move each year"]} />
      </Part>
      <Part title="Dating online with respect">
        <p>Use your own photos, say what you're looking for, and take a no the first time. Someone who answers slowly may be at work, at prayers or out of data.</p>
        <p>Next, read <L to="/meet-ethiopian-singles/">how to meet Ethiopian singles</L> or <L to="/safety-and-privacy/">how to stay safe</L>.</p>
        <p>Prefer Telegram? <L to="/habesha-telegram-dating/">Read about Habesha dating on Telegram</L></p>
      </Part>
      <Questions path="/ethiopian-dating" tint />
      <Related links={[R.addis, R.singles, R.habesha]} />
      <GetApp />
    </>
  );
}

export function MeetSingles() {
  return (
    <>
      <Top crumb="Meet Ethiopian singles" title="How to meet Ethiopian singles" lead="Meeting someone online is easier with a clear profile and a good first message. Here's how to do both." bg="#4536CF" />
      <Part title="Choose who you want to see">
        <p>Set your preferences first, and you'll spend your time on people who could be right for you.</p>
        <List items={["One region, all of Ethiopia, or anywhere in the world", "The youngest and oldest you'd like to meet, from 18 up", "Women, men or everyone", "Any religion, or the ones that matter to you"]} />
      </Part>
      <Part title="Dating with your faith" tint>
        <p>For many Ethiopians, faith comes first. Choose the religions you'd like to see, whether Orthodox, Muslim, Protestant or any.</p>
        <p>Muslim Habesha singles can choose to see only Muslim members, and say in their profile what matters to them, such as prayer or halal food.</p>
      </Part>
      <Part title="Make a profile people answer">
        <Notes items={[
          ["Start with your face", "Make the first photo a clear one of you alone, in daylight, without sunglasses. Then add one that shows something you enjoy."],
          ["Be specific", "“I like music” could be anyone. “I know every Aster Aweke song and can't sing one of them” starts a conversation."],
          ["Say what you want", "Marriage, a relationship or new friends: naming it saves everyone time."],
          ["Keep the rest private", "Leave out your phone number, workplace and address. You can share them later."],
        ]} />
      </Part>
      <Part title="Send a better first message" tint>
        <p>Ethiopian women and men on dating apps see a lot of “hi” and “hello dear”. Ask about something on their profile instead:</p>
        <List items={["“You hike! Have you been up Entoto, or somewhere better?”", "“Important question: buna or macchiato?”", "“Your photo looks like Hawassa. Is that the lake?”"]} />
        <p>Everyone tells beautiful Ethiopian women that they're beautiful. Notice anything else about her and you'll stand out.</p>
      </Part>
      <Part title="From match to first date">
        <p>When you both like each other, it's a match and your chat opens. Talk for a few days, have a video call, then meet somewhere public.</p>
        <p>Never send money to someone you haven't met, whatever the reason. Our <L to="/safety-and-privacy/">safety tips</L> show the warning signs.</p>
      </Part>
      <section id="cities" className="scroll-mt-[72px]"><div className="wrap py-[clamp(56px,7vw,104px)]"><h2 className="mb-10 text-[clamp(30px,3.6vw,48px)]">Singles in cities across Ethiopia</h2><CityGrid /></div></section>
      <Part title="How to join" tint>
        <p>Download the <L to="/#get">Android app</L> or join in Telegram. Add your photos, say who you'd like to meet, and start swiping. It's free. See <L to="/how-it-works/">how Tebesa works</L>.</p>
      </Part>
      <Questions path="/meet-ethiopian-singles" />
      <Related links={[R.addis, R.ethiopian, R.plus]} />
      <GetApp title="Someone's waiting to hear from you" />
    </>
  );
}

export function AddisAbaba() {
  return (
    <>
      <Top crumb="Dating in Addis Ababa" title="Dating in Addis Ababa" lead="It's a city of millions, and somehow you keep meeting the same five people. Here's how to change that." bg="#0B3F43" />
      <Part title="Meet singles in the capital">
        <p>Open Tebesa, choose Addis Ababa as your region and set who you'd like to meet. When you match, you can chat before you decide to meet.</p>
        <p>Traffic can turn a short trip into an hour, so ask which part of the city they live in before you pick a place.</p>
      </Part>
      <Part title="First date ideas" tint>
        <Notes items={[
          ["Coffee in Piassa", "The old centre is known for its coffee houses. Have a macchiato, then leave or stay as you like."],
          ["Fresh air at Entoto", "Entoto Park has walking paths, cafés and a view over the city. Go by day, and bring a jacket."],
          ["A walk in the middle of town", "Friendship Park and Unity Park are public, busy and easy to reach."],
          ["Lunch in Bole", "Busy, modern and easy to leave. Good if you work nearby and have an hour."],
          ["Meet Lucy", "The National Museum is home to Lucy, about 3.2 million years old. You won't run out of conversation."],
          ["Later on: a coffee ceremony", "Slow and personal. Save it for when you know each other better."],
        ]} />
      </Part>
      <Part title="Areas at a glance" tint><Notes items={[
        ["Bole", "Cafés, restaurants and the airport road. Easy for a first coffee after work."],
        ["Kazanchis", "Central and close to many offices. Good for a lunchtime meeting."],
        ["Piassa", "The old heart of the city, with historic coffee houses and pastry shops."],
        ["Sarbet and Old Airport", "Quieter streets with relaxed cafés and restaurants."],
        ["CMC and Ayat", "Newer neighbourhoods in the east. If one of you lives far away, agree on a place in the middle."],
      ]} /></Part>
      <Part title="Customs worth knowing">
        <p>Many couples keep things private at first, and families often meet only when it's serious. It's normal to take things slowly, and to talk about faith and family early.</p>
        <p>Whoever invites often pays, but splitting the bill is more and more common. If you're not sure, ask. It isn't rude.</p>
      </Part>
      <Part title="Getting there and back" tint>
        <p>Book your own ride in both directions, and don't be picked up from home on a first date. When you agree a time, say whether you mean Ethiopian or international time. “3 o'clock” can be 9 in the morning.</p>
      </Part>
      <Part title="Stay safe">
        <p>Tell a friend where you'll be, meet in daylight, and leave when you want to. Don't share your home address early on. There's more in our <L to="/safety-and-privacy/">safety tips</L>.</p>
      </Part>
      <Part title="Outside the capital" tint>
        <p>Tebesa works in <L to="/meet-ethiopian-singles/#cities">cities across Ethiopia</L>, including Adama, Hawassa and Bahir Dar. New to dating here? Read about <L to="/ethiopian-dating/">Ethiopian dating customs</L>.</p>
      </Part>
      <Questions path="/dating-in-addis-ababa" />
      <Related links={[R.singles, R.ethiopian, R.safety]} />
      <GetApp title="Meet someone in Addis" />
    </>
  );
}

export function CityGrid() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
      {CITIES.map(([name, text, to]) => (
        <li key={name} className="city"><h3 className="h3">{to ? <Link to={to} className="underline decoration-indigo decoration-2 underline-offset-4 hover:text-indigo">{name}</Link> : name}</h3><p className="mt-1.5 text-soft">{text}</p></li>
      ))}
    </ul>
  );
}
