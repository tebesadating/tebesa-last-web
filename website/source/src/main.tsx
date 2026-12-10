import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/instrument-sans";
import "@fontsource-variable/noto-sans-ethiopic";
import "./index.css";
import App from "./App";

const root = document.getElementById("root")!;
const app = <StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>;
// Built pages already contain their HTML; React only needs to take it over.
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
