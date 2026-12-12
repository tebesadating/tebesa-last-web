/* Languages. English is the main address; every other language lives under its code, such as /am/plus/.
 * The words are in src/i18n/<code>.json: English text on the left, translation on the right.
 * Every piece of text on a page is looked up there (see src/jsx/jsx-runtime.ts), so pages are only written once, in English. */
export const LOCALES = [
  { code: "en", name: "English", short: "EN" },
  { code: "am", name: "አማርኛ", short: "አማ" },
  { code: "om", name: "Afaan Oromoo", short: "OM" },
  { code: "ti", name: "ትግርኛ", short: "ትግ" },
  { code: "so", name: "Soomaali", short: "SO" },
  { code: "ar", name: "العربية", short: "ع", rtl: true },
] as { code: string; name: string; short: string; rtl?: boolean }[];

let current = LOCALES[0];
let words: Record<string, string> = {};
/** Text that has no translation yet (checked when the site is built). */
export const missing = new Set<string>();

export function setLocale(code: string, dictionary: Record<string, string> = {}) {
  current = LOCALES.find((l) => l.code === code) ?? LOCALES[0];
  words = dictionary;
}
export const locale = () => current;
export const prefix = (code = current.code) => (code === "en" ? "" : "/" + code);
/** "/am/plus/" → "am" */
export const localeOf = (path: string) => LOCALES.find((l) => l.code !== "en" && path.split("/")[1] === l.code)?.code ?? "en";

/** Translates a whole piece of text, keeping the spaces around it. */
export function tr(text: string): string {
  const key = text.trim();
  if (!key || current.code === "en") { if (key) missing.add(key); return text; }
  const found = words[key];
  if (found === undefined) { missing.add(key); return text; }
  const out = text.replace(key, () => found);
  return /^[.,،።፤፣]/.test(found) ? out.trimStart() : out; // no space before a full stop or comma
}
