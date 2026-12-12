import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/instrument-sans";
import "@fontsource-variable/noto-sans-ethiopic";
import "./index.css";
import App from "./App";
import { locale, localeOf, prefix, setLocale } from "./i18n";

const dictionaries = import.meta.glob<{ default: Record<string, string> }>("./i18n/*.json");

async function start() {
  const code = localeOf(location.pathname);
  if (code !== "en") setLocale(code, (await dictionaries[`./i18n/${code}.json`]()).default);
  document.documentElement.lang = code;
  document.documentElement.dir = locale().rtl ? "rtl" : "ltr";
  const root = document.getElementById("root")!;
  const app = <StrictMode><BrowserRouter basename={prefix() || "/"}><App /></BrowserRouter></StrictMode>;
  // Built pages already contain their HTML; React only needs to take it over.
  if (root.firstElementChild) hydrateRoot(root, app);
  else createRoot(root).render(app);
}
void start();
