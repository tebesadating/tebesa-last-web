import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import App from "./App";

/* Used only while building: turns each page into real HTML (see scripts/prerender.mjs). */
export * from "./seo";
export const render = (url: string) => renderToString(<StrictMode><StaticRouter location={url}><App /></StaticRouter></StrictMode>);
