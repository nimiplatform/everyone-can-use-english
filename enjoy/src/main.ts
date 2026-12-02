import { app, protocol } from "electron";
import { configureNimiElectronAppHostProfile } from "@nimiplatform/kit/shell/electron/host-profile";

configureNimiElectronAppHostProfile(app);
const { NIMI_ELECTRON_APP_ASSET_PROTOCOL_REGISTRATION } = await import("@nimiplatform/kit/shell/electron/main");
protocol.registerSchemesAsPrivileged([
  NIMI_ELECTRON_APP_ASSET_PROTOCOL_REGISTRATION,
  {
    scheme: "enjoy",
    privileges: {
      standard: true,
      secure: true,
      bypassCSP: false,
      allowServiceWorkers: false,
      supportFetchAPI: true,
      stream: true,
      codeCache: true,
      corsEnabled: true,
    },
  },
]);
await import("./host.js");
