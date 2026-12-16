import { EMAIL, FAQ } from "./data";
import { locale, prefix, tr } from "./i18n";

/* Everything Google and social networks read about each page. */

/** The address the site will live at. Change this one line if the domain is different. */
export const SITE = "https://tebesadating.com";
/** Date of the last real content change (shown to Google in the sitemap). */
export const UPDATED = "2026-12-16";

type Meta = { title: string; description: string; crumb: string; noindex?: boolean };

export const META: Record<string, Meta> = {
  "/": { crumb: "Home", title: "Tebesa: Free Habesha & Ethiopian Dating App on Telegram", description: "Meet Ethiopian and Habesha singles free on Tebesa. Use the dating app on Telegram, Android or the web, in Ethiopia and worldwide." },
  "/ethiopian-dating": { crumb: "Ethiopian dating", title: "Ethiopian Dating Guide: Customs, Family and First Dates", description: "A plain guide to dating in Ethiopia: how couples meet, what family and faith mean, coffee, holidays, and what to know before a first date." },
  "/meet-ethiopian-singles": { crumb: "Meet Ethiopian singles", title: "Meet Ethiopian Singles Online – Women and Men | Tebesa", description: "How to meet Ethiopian singles online: find people by region, age and religion, write a profile that gets replies, and send a better first message." },
  "/dating-in-addis-ababa": { crumb: "Dating in Addis Ababa", title: "Dating in Addis Ababa – First Date Ideas and Singles | Tebesa", description: "Meet singles in Addis Ababa on Tebesa, a free Ethiopian dating app. First date ideas from Entoto to Piassa, getting around, and staying safe." },
  "/habesha-dating": { crumb: "Habesha dating", title: "Habesha Dating App – Meet Habesha Singles Free | Tebesa", description: "Tebesa is a free Habesha dating app for singles in Ethiopia and around the world. Use it on Telegram, Android or the web, in six languages." },
  "/habesha-telegram-dating": { crumb: "Habesha Telegram dating", title: "Habesha Telegram Dating – Free Dating Bot | Tebesa", description: "Date on Telegram with Tebesa, a free Habesha dating bot. Make a profile, match and chat with nothing to install. Safer than dating groups." },
  "/safety-and-privacy": { crumb: "Safety and privacy", title: "Safety and Privacy – Private Ethiopian Dating | Tebesa", description: "What other people can and can't see on Tebesa, how to block or report someone, how to spot a dating scam, and how to meet safely in Ethiopia." },
  "/about-us": { crumb: "About us", title: "About Tebesa Dating – Made for Ethiopian Singles", description: "Tebesa is a dating app for Ethiopian and Habesha singles aged 18 and over, on Android and Telegram. Read why we made it, how it makes money, and how to contact us." },
  "/how-it-works": { crumb: "How it works", title: "How Tebesa Works – Ethiopian Dating App in 4 Steps", description: "Choose your language, make a profile, swipe and chat. See how Tebesa, the free Ethiopian dating app, works in four steps." },
  "/plus": { crumb: "Tebesa Plus", title: "Tebesa Plus – Features and Prices in Birr", description: "See who likes you, send messages before you match and browse privately with Tebesa Plus. Pay in Birr with telebirr." },
  "/help": { crumb: "Help", title: "Help and Questions | Tebesa Dating", description: "Answers about joining Tebesa, matching and chatting, paying with telebirr, staying safe, and deleting your account." },
  "/privacy": { crumb: "Privacy", title: "Privacy | Tebesa Dating", description: "What information Tebesa collects, what other people can see, and how to delete your data." },
  "/terms": { crumb: "Terms", title: "Terms | Tebesa Dating", description: "The rules for using Tebesa, how Tebesa Plus payments work, and how to leave." },
  "/join": { crumb: "Join", title: "Join Tebesa Dating Free", description: "Create your free Tebesa account and meet Ethiopian singles.", noindex: true },
  "/login": { crumb: "Log in", title: "Log In | Tebesa Dating", description: "Log in to Tebesa Dating.", noindex: true },
};
export const NOT_FOUND: Meta = { crumb: "Page not found", title: "Page Not Found | Tebesa Dating", description: "This page doesn't exist.", noindex: true };

/** Old addresses → where they live now. A small redirect page is built for each. */
export const REDIRECTS: Record<string, string> = {
  "/about": "/about-us", "/safety": "/safety-and-privacy", "/privacy.html": "/privacy",
  "/free-dating-site-ethiopia": "/ethiopian-dating", "/ethiopian-dating-site": "/ethiopian-dating", "/ethiopian-dating-app": "/how-it-works",
  "/ethiopian-women-for-marriage": "/meet-ethiopian-singles", "/ethiopian-men-dating": "/meet-ethiopian-singles", "/dating-in-ethiopia-cities": "/meet-ethiopian-singles", "/ethiopian-dating-abroad": "/meet-ethiopian-singles",
  "/telegram-dating-bot-ethiopia": "/habesha-telegram-dating", "/online-dating-safety-ethiopia": "/safety-and-privacy",
};

/** Questions shown at the bottom of pages. Google's structured data is built from the same list, so it always matches the page. */
export const PAGE_FAQ: Record<string, { q: string; a: string }[]> = {
  "/": [FAQ[0], FAQ[2], FAQ[4], FAQ[9]],
  "/ethiopian-dating": [
    { q: "Do Ethiopians date people from another religion?", a: "Some do, and some families object. It's kinder to ask early than to find out months later." },
    { q: "What is shimagile?", a: "Shimagile are respected elders. In a traditional engagement, the man's family sends them to ask the woman's family for her hand." },
    { q: "What does “2 o'clock” mean in Ethiopia?", a: "Often 8 in the morning. Ethiopian time starts counting at sunrise, so there's a six-hour difference." },
    { q: "Is there a dating app made for Ethiopia?", a: "Yes. Tebesa Dating is made for Ethiopians, and you can use it on Android or inside Telegram." },
  ],
  "/meet-ethiopian-singles": [
    { q: "Is it free to meet Ethiopian singles on Tebesa?", a: "Yes. Making a profile, matching and chatting are free. Tebesa Plus adds extras." },
    { q: "How can I meet Ethiopian women online?", a: "Make a free profile with a clear photo, choose to see women, and set the age and region. When you both like each other, you can chat." },
    { q: "How can I meet Ethiopian men online?", a: "It works the same way: choose to see men and like the ones who interest you. You decide who you match with." },
    { q: "Can I meet Ethiopian singles if I live abroad?", a: "Yes. You can look for people in Ethiopia or anywhere in the world." },
  ],
  "/dating-in-addis-ababa": [
    { q: "Is there a dating app for Addis Ababa?", a: "Yes. Tebesa is a free Ethiopian dating app. Choose Addis Ababa as your region to see people there." },
    { q: "What is a good first date in Addis Ababa?", a: "Coffee in a busy place such as Piassa or Bole. It's relaxed, public and easy to keep short." },
    { q: "Do I need to download an app?", a: "No. You can use Tebesa inside Telegram." },
    { q: "Where do singles meet in Addis Ababa?", a: "Through friends, church or mosque, work, and more and more online. On Tebesa you can choose Addis Ababa as your region and meet people near you." },
  ],
  "/habesha-dating": [
    { q: "What is the best Habesha dating app?", a: "Tebesa is made for Habesha singles. It's free to match and chat, works in Telegram and on Android, and speaks six languages." },
    { q: "Is Tebesa free?", a: "Yes. Making a profile, matching and chatting are free. Tebesa Plus adds extras." },
    { q: "Can I meet Habesha singles abroad?", a: "Yes. You can look for people in Ethiopia or anywhere in the world." },
  ],
  "/habesha-telegram-dating": [
    { q: "Is there a Habesha dating group on Telegram?", a: "Tebesa isn't a group. It's a private dating bot: profiles aren't posted in a chat, and chats open when you both like each other." },
    { q: "Is the Tebesa Telegram bot free?", a: "Yes. Matching and chatting are free. Tebesa Plus adds extras." },
    { q: "What is the name of the Tebesa bot?", a: "@tebesadating_bot. Be careful of copies with similar names." },
  ],
  "/safety-and-privacy": [
    { q: "Can people find my Telegram account through Tebesa?", a: "Your Telegram username isn't shown to other members. Don't write it in your bio if you want to keep it private." },
    { q: "How do I delete my account?", a: "Open Settings in the app and choose Delete account." },
    { q: "How old do I have to be?", a: "At least 18." },
    { q: "What should I do if a match asks for money?", a: "Don't send it. Report them with the shield button in the chat, and block them." },
    { q: "Can I hide that I'm online?", a: "Yes. Turn off Online status in Privacy settings." },
  ],
  "/how-it-works": [
    { q: "How does Tebesa work?", a: "Make a free profile, like the people who interest you, and chat when you both like each other." },
    { q: "Do I need a phone number?", a: "No. You sign up with your email or Telegram." },
    { q: "What happens when I unmatch someone?", a: "The match and the chat disappear for both of you, and neither of you can send messages anymore." },
    { q: "How many super likes do I get?", a: "One a day for free, or five a day with Tebesa Plus." },
  ],
  "/help": FAQ,
  "/plus": [
    ...FAQ.filter((f) => f.group === "Payment"),
    { q: "Is Tebesa free without Plus?", a: "Yes. Matching and chatting are always free. Plus only adds extras." },
    { q: "What happens when Plus ends?", a: "You go back to the free plan. Your matches and chats stay." },
  ],
};

/** "/plus/" → "/plus" */
export const clean = (path: string) => path.replace(/\/+$/, "") || "/";
export const metaFor = (path: string) => META[clean(path)] ?? NOT_FOUND;
export const urlFor = (path: string, code = locale().code) => SITE + prefix(code) + (clean(path) === "/" ? "/" : clean(path) + "/");

const ORG = { "@type": "Organization", "@id": SITE + "/#organization", name: "Tebesa Dating", alternateName: "Tebesa", description: "Tebesa Dating is an online dating platform designed to help Ethiopian and Habesha singles discover meaningful connections and meet compatible people.", url: SITE + "/", logo: SITE + "/icon-512.png", email: EMAIL, sameAs: ["https://t.me/tebesadating_bot"], contactPoint: { "@type": "ContactPoint", contactType: "customer support", email: EMAIL } };

export function jsonLd(path: string): object[] {
  const p = clean(path), m = META[p], url = urlFor(p);
  if (!m || m.noindex) return [];
  const out: object[] = p === "/"
    ? [{ "@context": "https://schema.org", "@graph": [
        ORG,
        { "@type": "WebSite", "@id": SITE + "/#website", name: "Tebesa Dating", alternateName: "Tebesa", url, inLanguage: locale().code, publisher: { "@id": ORG["@id"] } },
        { "@type": "WebPage", "@id": url + "#webpage", url, name: tr(m.title), description: tr(m.description), inLanguage: locale().code, dateModified: UPDATED, isPartOf: { "@id": SITE + "/#website" }, about: { "@id": ORG["@id"] } },
        { "@type": "MobileApplication", name: "Tebesa Dating", operatingSystem: "ANDROID", applicationCategory: "SocialNetworkingApplication", downloadUrl: "https://github.com/tebesadating/tebesa-last-app/releases/latest/download/tebesa-dating.apk", offers: { "@type": "Offer", price: "0", priceCurrency: "ETB" }, publisher: { "@id": ORG["@id"] } },
      ] }]
    : [
        { "@context": "https://schema.org", "@type": p === "/about-us" ? "AboutPage" : "WebPage", name: tr(m.title), description: tr(m.description), url, inLanguage: locale().code, dateModified: UPDATED, isPartOf: { "@type": "WebSite", name: "Tebesa Dating", url: SITE + "/" } },
        { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Tebesa", item: urlFor("/") }, { "@type": "ListItem", position: 2, name: tr(m.crumb), item: url }] },
      ];
  const faq = PAGE_FAQ[p];
  if (faq) out.push({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: tr(f.q), acceptedAnswer: { "@type": "Answer", text: tr(f.a) } })) });
  return out;
}
