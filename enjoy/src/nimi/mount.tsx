import { useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import type { NimiAppSession, NimiAppScope } from "@nimiplatform/kit/core/app-session";
import { NimiAppAccessGate, NimiAppSessionProvider, NimiConnectionDock } from "@nimiplatform/kit/auth/app";
import { NimiThemeProvider, TooltipProvider } from "@nimiplatform/kit/ui";
import { NimiAppChrome } from "@nimiplatform/kit/ui/app-chrome";
import { bindEnjoySession } from "./session";
import { ModelSettings } from "./settings";
import "../../../assets/nimi.css";
import pkg from "../../package.json";

function Workspace({ children }: {children: ReactNode}) {
  const [settings, setSettings] = useState(false);
  const zh = navigator.language.startsWith("zh");
  return <div className="enjoy-workspace"><div className="enjoy-model-bar"><button onClick={() => setSettings(!settings)} aria-expanded={settings}>
    {settings ? (zh ? "返回学习" : "Back to practice") : (zh ? "模型设置" : "Model settings")}
  </button></div>
  {settings && <div className="enjoy-model-panel"><ModelSettings /></div>}
  <div hidden={settings} className="enjoy-product">{children}</div></div>;
}

export function mountEnjoy(session: NimiAppSession, platform: "web" | "desktop", product: ReactNode) {
  bindEnjoySession(session);
  const root = createRoot(document.getElementById("app")!);
  const language = navigator.language.startsWith("zh") ? "zh" : "en";
  root.render(<NimiThemeProvider accentPack="nimi-accent"><TooltipProvider><NimiAppSessionProvider session={session}>
    {platform === "web" ? <><NimiConnectionDock language={language} /><NimiAppAccessGate title="Enjoy" language={language} retainWebView>
      {view => <Workspace key={view.viewKey}>{product}</Workspace>}
    </NimiAppAccessGate></> : <><NimiAppChrome metadata={{ name: "Enjoy", version: pkg.version, license: pkg.license }} locale={language} />
    <NimiAppAccessGate title="Enjoy" language={language}>{(scope: NimiAppScope) => <Workspace key={scope.viewKey}>{product}</Workspace>}</NimiAppAccessGate></>}
  </NimiAppSessionProvider></TooltipProvider></NimiThemeProvider>);
  void session.start();
  return () => { root.unmount(); session.dispose(); };
}
