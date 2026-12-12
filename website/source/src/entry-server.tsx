import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import App from "./App";
import { prefix, setLocale } from "./i18n";

/* Used only while building: turns each page into real HTML (see scripts/prerender.mjs). */
export * from "./seo";
export { LOCALES, missing, prefix, tr } from "./i18n";
const dictionaries = import.meta.glob<{ default: Record<string, string> }>("./i18n/*.json", { eager: true });
export const use = (code: string) => setLocale(code, dictionaries[`./i18n/${code}.json`]?.default);
export const render = (url: string) => renderToString(<StrictMode><StaticRouter basename={prefix() || "/"} location={prefix() + url}><App /></StaticRouter></StrictMode>);
