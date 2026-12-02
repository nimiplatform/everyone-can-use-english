import { app, BrowserWindow, protocol, net, ipcMain, session, webContents, Menu, type MenuItemConstructorOptions } from "electron";
import { pathToFileURL } from "node:url";
import { registerNimiElectronAppBridge, isAllowedElectronRendererUrl, createNimiElectronAppChromeHost } from "@nimiplatform/kit/shell/electron/main";
import path from "path";
import { version as appVersion } from "../package.json";
import fs from "fs-extra";
import ElectronSquirrelStartup from "electron-squirrel-startup";
import contextMenu from "electron-context-menu";
import { t } from "i18next";

const { default: settings } = await import("@main/settings");
const { default: log } = await import("@main/logger");
const { default: mainWindow } = await import("@main/window");
const { provideLibrary } = await import("./main/library-provider");
const appId = "io.github.nimiplatform.everyone-can-use-english";
app.setName("Enjoy");
if (process.platform === "win32") app.setAppUserModelId((__NIMI_ELECTRON_PRODUCTION__ ? "ai.nimi.apps." : "ai.nimi.dev.apps.") + appId);

function readDevelopmentRendererUrl(): string {
  const flag = '--nimi-dev-renderer-url';
  const prefix = '--nimi-dev-renderer-url=';
  const hasDevelopmentRendererArgument = process.argv.some((value) => value === flag || value.startsWith(prefix));
  if (__NIMI_ELECTRON_PRODUCTION__ && hasDevelopmentRendererArgument) {
    throw new Error('The production Electron bundle rejects --nimi-dev-renderer-url.');
  }
  if (process.argv.includes(flag)) throw new Error('Nimi development renderer URL is missing.');
  const values = process.argv.filter((value) => value.startsWith(prefix));
  if (values.length === 0) return '';
  if (values.length !== 1) throw new Error('Nimi development renderer URL must be singular.');
  const selected = values[0];
  if (!selected) throw new Error('Nimi development renderer URL is missing.');
  const raw = selected.slice(prefix.length);
  const parsed = new URL(raw);
  if (
    parsed.protocol !== 'http:'
    || !['127.0.0.1', 'localhost', '[::1]', '::1'].includes(parsed.hostname.toLowerCase())
    || !parsed.port
    || parsed.username
    || parsed.password
    || (parsed.pathname !== '/' && parsed.pathname !== '')
    || parsed.search
    || parsed.hash
  ) {
    throw new Error('Nimi development renderer URL must be exact loopback.');
  }
  return parsed.origin;
}

const rendererUrl = readDevelopmentRendererUrl() || pathToFileURL(path.resolve(import.meta.dirname, "../dist/renderer/index.html")).href;
const allowedRendererUrls = [rendererUrl];
const chromeHost = createNimiElectronAppChromeHost({
  app, allowedRendererUrls, metadata: { name: "Enjoy", version: appVersion },
  menu: { buildFromTemplate: template => Menu.buildFromTemplate(template as MenuItemConstructorOptions[]),
    setApplicationMenu: menu => Menu.setApplicationMenu(menu as Electron.Menu | null) },
});
let libraryScope: AbortController | undefined;
const logger = log.scope("main");

app.commandLine.appendSwitch("enable-features", "SharedArrayBuffer");

if (!__NIMI_ELECTRON_PRODUCTION__) {
  app.disableHardwareAcceleration();
  app.commandLine.appendSwitch("disable-software-rasterizer");
}


// Add context menu
contextMenu({
  showSearchWithGoogle: false,
  showInspectElement: false,
  showLookUpSelection: false,
  showLearnSpelling: false,
  showSelectAll: false,
  labels: {
    copy: t("copy"),
    cut: t("cut"),
    paste: t("paste"),
    selectAll: t("selectAll"),
  },
  shouldShowMenu: (_event, params) => {
    return params.isEditable || !!params.selectionText;
  },
  prepend: (
    _defaultActions,
    parameters,
    browserWindow: BrowserWindow,
    _event
  ) => [
    {
      label: t("lookup"),
      visible:
        parameters.selectionText.trim().length > 0 &&
        !parameters.selectionText.trim().includes(" "),
      click: () => {
        const { x, y, selectionText } = parameters;
        browserWindow.webContents.send("on-lookup", selectionText, "", {
          x,
          y,
        });
      },
    },
    {
      label: t("aiTranslate"),
      visible: parameters.selectionText.trim().length > 0,
      click: () => {
        const { x, y, selectionText } = parameters;
        browserWindow.webContents.send("on-translate", selectionText, { x, y });
      },
    },
  ],
});

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (ElectronSquirrelStartup) {
  app.quit();
}



// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
void app.whenReady().then(async () => {
  registerNimiElectronAppBridge({
    appId, allowedRendererUrls, ipcMain, chromeHost,
    assetMediaPlatform: { protocol, webRequest: session.defaultSession.webRequest, webContents },
    onSessionReady(services) {
      libraryScope?.abort();
      const scope = libraryScope = new AbortController();
      void provideLibrary(services.integration, scope.signal).catch(error => { if (!scope.signal.aborted) logger.error(error.message); });
    },
    onSessionInvalidated() { libraryScope?.abort(); app.quit(); },
  });
  protocol.handle("enjoy", async (request) => {
    const url = new URL(request.url);
    if (url.hostname !== "library") return new Response(null, { status: 404 });
    const relative = decodeURIComponent(url.pathname).slice(1);
    const directory = /^(audios|videos|recordings|speeches|segments|documents)\//.test(relative)
      ? settings.userDataPath() : settings.libraryPath();
    if (!directory) return new Response(null, { status: 403 });
    try {
      const root = await fs.realpath(directory);
      const file = await fs.realpath(path.join(root, relative));
      if (!file.startsWith(root + path.sep)) return new Response(null, { status: 403 });
      return net.fetch(pathToFileURL(file).href, { headers: request.headers });
    } catch { return new Response(null, { status: 404 }); }

  });

  void mainWindow.init(rendererUrl, url => isAllowedElectronRendererUrl(url, allowedRendererUrls), window => chromeHost.bindWindow(window));
});

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on("window-all-closed", () => {
  app.quit();
});

app.on("activate", () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    void mainWindow.init(rendererUrl, url => isAllowedElectronRendererUrl(url, allowedRendererUrls), window => chromeHost.bindWindow(window));
  }
});

// Clean up cache folder before quit
app.on("before-quit", () => {
  libraryScope?.abort();
  try {
    fs.emptyDirSync(settings.cachePath());
  } catch (err) {}
});
