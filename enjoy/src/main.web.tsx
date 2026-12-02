import { createWebNimiAppSession, type NimiRemoteAppConfig } from "@nimiplatform/kit/auth/app/web";
import { Companion } from "./nimi/companion";
import { mountEnjoy } from "./nimi/mount";

declare const __NIMI_APP_WEB_CONFIG__: NimiRemoteAppConfig;
const dispose = mountEnjoy(createWebNimiAppSession(__NIMI_APP_WEB_CONFIG__), "web", <Companion />);
if (import.meta.hot) import.meta.hot.dispose(dispose);
