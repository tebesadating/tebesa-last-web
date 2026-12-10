import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Accordion } from "../components/ui";
import { PAGE_FAQ } from "../seo";
import { CITIES } from "../data";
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
      </Part>
      <Questions path="/ethiopian-dating" tint />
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
      <Part title="Make a profile people answer" tint>
        <Notes items={[
          ["Start with your face", "Make the first photo a clear one of you alone, in daylight, without sunglasses. Then add one that shows something you enjoy."],
          ["Be specific", "“I like music” could be anyone. “I know every Aster Aweke song and can't sing one of them” starts a conversation."],
          ["Say what you want", "Marriage, a relationship or new friends: naming it saves everyone time."],
          ["Keep the rest private", "Leave out your phone number, workplace and address. You can share them later."],
        ]} />
      </Part>
      <Part title="Send a better first message">
        <p>Ethiopian women and men on dating apps see a lot of “hi” and “hello dear”. Ask about something on their profile instead:</p>
        <List items={["“You hike! Have you been up Entoto, or somewhere better?”", "“Important question: buna or macchiato?”", "“Your photo looks like Hawassa. Is that the lake?”"]} />
        <p>Everyone tells beautiful Ethiopian women that they're beautiful. Notice anything else about her and you'll stand out.</p>
      </Part>
      <Part title="From match to first date" tint>
        <p>When you both like each other, it's a match and your chat opens. Talk for a few days, have a video call, then meet somewhere public.</p>
        <p>Never send money to someone you haven't met, whatever the reason. Our <L to="/safety-and-privacy/">safety tips</L> show the warning signs.</p>
      </Part>
      <section id="cities" className="scroll-mt-[72px]"><div className="wrap py-[clamp(56px,7vw,104px)]"><h2 className="mb-10 text-[clamp(30px,3.6vw,48px)]">Singles in cities across Ethiopia</h2><CityGrid /></div></section>
      <Part title="How to join" tint>
        <p>Download the <L to="/#get">Android app</L> or join in Telegram. Add your photos, say who you'd like to meet, and start swiping. It's free. See <L to="/how-it-works/">how Tebesa works</L>.</p>
      </Part>
      <Questions path="/meet-ethiopian-singles" />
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
      <Part title="Getting there and back">
        <p>Book your own ride in both directions, and don't be picked up from home on a first date. When you agree a time, say whether you mean Ethiopian or international time. “3 o'clock” can be 9 in the morning.</p>
      </Part>
      <Part title="Stay safe" tint>
        <p>Tell a friend where you'll be, meet in daylight, and leave when you want to. Don't share your home address early on. There's more in our <L to="/safety-and-privacy/">safety tips</L>.</p>
      </Part>
      <Part title="Outside the capital">
        <p>Tebesa works in <L to="/meet-ethiopian-singles/#cities">cities across Ethiopia</L>, including Adama, Hawassa and Bahir Dar. New to dating here? Read about <L to="/ethiopian-dating/">Ethiopian dating customs</L>.</p>
      </Part>
      <Questions path="/dating-in-addis-ababa" tint />
      <GetApp title="Meet someone in Addis" />
    </>
  );
}

export function CityGrid() {
  return (
    <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-4">
      {CITIES.map(([name, text, to]) => (
        <li key={name} className="border-t-2 border-ink/10 py-5"><h3 className="h3">{to ? <Link to={to} className="underline decoration-indigo decoration-2 underline-offset-4 hover:text-indigo">{name}</Link> : name}</h3><p className="mt-1.5 text-soft">{text}</p></li>
      ))}
    </ul>
  );
}
