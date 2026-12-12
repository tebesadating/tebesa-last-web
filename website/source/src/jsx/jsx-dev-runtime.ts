// @ts-nocheck: React's development version of the same thing
import * as R from "react/jsx-dev-runtime";
import { translate } from "./jsx-runtime";
export const Fragment = R.Fragment;
export const jsxDEV = (type, props, ...rest) => R.jsxDEV(type, translate(type, props), ...rest);
