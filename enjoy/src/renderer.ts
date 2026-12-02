import { createElement, lazy, Suspense } from "react";
import { createDesktopNimiAppSession } from "@nimiplatform/kit/auth/app/desktop";
import { installNimiShellRuntimeBridge } from "@nimiplatform/kit/shell/renderer/bridge";
import { mountEnjoy } from "./nimi/mount";
import "./index.css";
import "./renderer/i18n";

installNimiShellRuntimeBridge();
const Enjoy = lazy(() => import("./renderer/app"));
const dispose = mountEnjoy(createDesktopNimiAppSession(), "desktop", createElement(Suspense, {}, createElement(Enjoy)));
if (import.meta.hot) import.meta.hot.dispose(dispose);

declare global {
  interface Window { __ENJOY_APP__: EnjoyAppType; }
  namespace JSX { interface IntrinsicElements { vocabulary: any; } }
}
