/* React's own JSX, plus translation: text inside page elements goes through tr() before it is shown. */
import * as R from "react/jsx-runtime";
import { tr } from "../i18n";

export const Fragment = R.Fragment;
const ATTRS = ["alt", "aria-label", "placeholder", "title"];
const text = (c: unknown) => (typeof c === "string" ? tr(c) : c);

export function translate(type: unknown, props: Record<string, unknown>) {
  // Page elements, fragments and router links. Our own components pass their text on to one of these.
  if (typeof type === "function") return props;
  const p = { ...props };
  if ("children" in p) p.children = Array.isArray(p.children) ? p.children.map(text) : text(p.children);
  for (const a of ATTRS) if (typeof p[a] === "string") p[a] = tr(p[a] as string);
  return p;
}
type Make = (type: never, props: never, key?: never) => unknown;
export const jsx = (type: unknown, props: Record<string, unknown>, key?: string) => (R.jsx as Make)(type as never, translate(type, props) as never, key as never);
export const jsxs = (type: unknown, props: Record<string, unknown>, key?: string) => (R.jsxs as Make)(type as never, translate(type, props) as never, key as never);
