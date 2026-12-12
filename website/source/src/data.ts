/* All site-wide facts live here so prices, links and answers only need changing once. */

export const TELEGRAM = "https://t.me/tebesaadmin";
export const TELEGRAM_NAME = "@tebesaadmin";
export const EMAIL = "support@tebesadating.com";

/** The round buttons at the bottom of every page. Put your own page addresses here. */
export const SOCIAL = {
  Telegram: "https://t.me/tebesadating_bot",
  // Empty = button hidden. Put the full page address in, like "https://www.tiktok.com/@yourname".
  TikTok: "",
  Facebook: "",
  Instagram: "",
};
export const BOT = "https://t.me/tebesadating_bot";
export const BOT_NAME = "@tebesadating_bot";
/* The app comes from GitHub's APK generator (repo tebesadating/tebesa-last-app, Actions "Build APK").
 * For now: the newest test build (debug-latest), replaced on every build. When the signing key is in the
 * repo secrets, switch to ".../releases/latest/download/tebesa-dating.apk" (newest signed build). */
export const APK = "https://github.com/tebesadating/tebesa-last-app/releases/download/debug-latest/Tebesa-Last-debug.apk";
export const APK_INFO = "Android, newest version, about 19 MB";

export const PLANS = [
  { id: "day", name: "1 day", birr: "100 Birr", usd: "$3", usdNote: "One payment. It doesn't renew.", polar: "https://buy.polar.sh/polar_cl_uQ1O6soxsafjzgIDhz1EquPj7JTMPgORRC2RA16EYBQ" },
  { id: "week", name: "1 week", birr: "500 Birr", usd: "$10", usdNote: "Renews every week. Cancel any time.", polar: "https://buy.polar.sh/polar_cl_aJMe3qOS2kMoC4sk1PWqpO2JXnuTYN3xcG7ya2gDWGq" },
  { id: "month", name: "1 month", birr: "1500 Birr", usd: "$24.80", usdNote: "Renews every month. Cancel any time.", polar: "https://buy.polar.sh/polar_cl_OJbCPA7jwwQAHmV6lhZ4rl5nzp97XitbgQqTq0CKLWF" },
];

export const PERKS = [
  ["See who likes you", "Open your Likes list without guessing."],
  ["Unlimited likes", "Like as many people as you want."],
  ["Rewind", "Bring back the last person you swiped."],
  ["3 messages a day before a match", "Say hello first."],
  ["Ghost Mode", "Browse privately and stay out of everyone's Likes list."],
];

/* Words taken from the app's own language files. */
export const LANGS = [
  { code: "am", name: "አማርኛ", hi: "እንደምን ዋሉ", hero: "ቀጣዩን ግንኙነትዎን ያግኙ", likes: "የወደዱዎት", matches: "ተዛማጆች", unread: "ያልተነበቡ", picks: "ለእርስዎ የተመረጡ", all: "ሁሉንም ይመልከቱ" },
  { code: "en", name: "English", hi: "Good afternoon", hero: "Discover your next connection", likes: "Likes you", matches: "Matches", unread: "Unread", picks: "Top picks for you", all: "See all" },
  { code: "om", name: "Afaan Oromoo", hi: "Akkam ooltan", hero: "Walitti dhufeenya kee itti aanu argadhu", likes: "Kan si jaallatan", matches: "Walsimannaa", unread: "Hin dubbifamne", picks: "Filannoowwan siif", all: "Hunda ilaali" },
  { code: "ti", name: "ትግርኛ", hi: "ከመይ ውዒልካ", hero: "ዝቕጽል ርክብካ ርከብ", likes: "ዝፈተዉኻ", matches: "ዝተሰማምዑ", unread: "ዘይተነበቡ", picks: "ንኣኻ ዝተመርጹ", all: "ኩሉ ርአ" },
  { code: "so", name: "Soomaali", hi: "Galab wanaagsan", hero: "Hel xiriirkaaga xiga", likes: "Kuwa ku jecel", matches: "Isku-beegyo", unread: "Aan la akhrin", picks: "Adiga kuu gaar ah", all: "Arag dhammaan" },
  { code: "ar", name: "العربية", hi: "مساء الخير", hero: "اكتشف علاقتك القادمة", likes: "معجبون بك", matches: "التوافقات", unread: "غير مقروءة", picks: "أفضل الاختيارات لك", all: "عرض الكل", rtl: true },
];

export const CITIES: [string, string, string?][] = [
  ["Addis Ababa", "Coffee in Piassa, a walk at Entoto, lunch in Bole.", "/dating-in-addis-ababa/"],
  ["Adama", "Close enough to the capital to meet people in both."],
  ["Hawassa", "The lakeside does half the work of a first date."],
  ["Bahir Dar", "Lake Tana, palm trees and a slow evening walk."],
  ["Dire Dawa", "Warm nights, and a mix of Somali, Oromo and Amharic."],
  ["Mekelle", "Find someone who speaks your Tigrinya."],
  ["Gondar", "Castles make a good backdrop for getting to know someone."],
  ["Jimma", "Coffee country. You know what to order."],
];

export const STARTERS = [
  { q: "Buna or macchiato?", why: "Whoever says tea has some explaining to do.", bg: "#5B4CF0", fg: "#fff" },
  { q: "Who makes the best shiro you've ever eaten?", why: "The right answer is your mother. Ask for the runner-up.", bg: "#F5A524", fg: "#1D1547" },
  { q: "Teddy Afro or Aster Aweke on a long drive?", why: "Both is allowed. Neither is not.", bg: "#0B3F43", fg: "#fff" },
  { q: "Where should we watch the sun go down?", why: "Entoto, Hawassa or a rooftop in Bole.", bg: "#EFEBFF", fg: "#1D1547" },
  { q: "How many cousins would I have to meet?", why: "Be honest. They'll need time to prepare.", bg: "#14B8A6", fg: "#0C2B2B" },
];

export type QA = { q: string; a: string; group: string };
export const FAQ: QA[] = [
  { group: "Getting started", q: "How do I get Tebesa?", a: "On Android, tap Download the Tebesa app and open the file. Your phone may ask you to allow installs from your browser. On iPhone or a computer, use our Telegram bot, @tebesadating_bot." },
  { group: "Getting started", q: "Who can join?", a: "Anyone aged 18 or over. Tebesa is made for Ethiopians, wherever they live." },
  { group: "Getting started", q: "Do I need a phone number?", a: "No. You sign up with your email or your Telegram account." },
  { group: "Getting started", q: "Which languages can I use?", a: "Amharic, English, Afaan Oromoo, Tigrinya, Somali and Arabic. You choose one when you open the app and can change it in Settings." },
  { group: "Matches and chat", q: "How does matching work?", a: "When you like someone and they like you back, it's a match and you can chat. Each card shows a score based on what you share: interests, what you're both looking for, religion, place and age." },
  { group: "Matches and chat", q: "Can I message someone before we match?", a: "Yes, with Tebesa Plus. You can send three messages a day to people you haven't matched with." },
  { group: "Matches and chat", q: "Can I look only in my region?", a: "Yes. Choose any of Ethiopia's regions, all of Ethiopia, or the whole world in your Discovery settings." },
  { group: "Payment", q: "How do I pay for Tebesa Plus?", a: "In Ethiopia, pay in Birr with telebirr and upload a screenshot of the receipt in the app. Anywhere else, pay by card in US dollars through Polar." },
  { group: "Payment", q: "Does Tebesa Plus renew by itself?", a: "telebirr payments never renew. By card, the day pass is a single payment, and the week and month plans renew until you cancel." },
  { group: "Safety", q: "Someone asked me for money. What should I do?", a: "Don't send it. Report them from the menu in your chat, then block them." },
  { group: "Safety", q: "How do I block or report someone?", a: "Open the chat, tap the three dots and choose Block or Report. A person you block can't message you or see your profile." },
  { group: "Account", q: "How do I delete my account?", a: "Go to Settings, scroll to the bottom and tap Delete account. Your profile, matches and messages are removed for good." },
];
