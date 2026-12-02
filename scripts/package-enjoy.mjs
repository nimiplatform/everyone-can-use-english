import path from "node:path";
import { execFileSync } from "node:child_process";
import { access, cp, mkdir, mkdtemp, rm } from "node:fs/promises";
import { packager } from "@electron/packager";
import { createRequire } from "node:module";
import pkg from "../package.json" with { type: "json" };

const local = path.resolve(".nimi/local");
await mkdir(local, { recursive: true });
const staging = await mkdtemp(path.join(local, "package-"));
try {
  execFileSync("pnpm", ["--config.node-linker=hoisted", "--filter", pkg.name, "deploy", "--prod", "--legacy", staging], { stdio: "inherit" });
  const stagedRequire = createRequire(path.join(staging, "package.json"));
  for (const dependency of ["ffmpeg-static", "@andrkrn/ffprobe-static"]) {
    await access(stagedRequire(dependency), 1);
  }
  const mac = process.platform === "darwin";
  const resources = path.join(local, "build-resources", "nimi-native");
  if (mac) {
    const requireKit = createRequire(createRequire(import.meta.url).resolve("@nimiplatform/kit/shell/electron/host-profile"));
    const nativeRoot = path.dirname(requireKit.resolve("@nimiplatform/kit-protected-local-darwin-arm64"));
    await cp(nativeRoot, path.join(resources,"protected-local"), { recursive: true, dereference: true });
  }
  const [output] = await packager({
    dir: staging, out: path.resolve("enjoy/out"), overwrite: true,
    name: "Enjoy", executableName: "enjoy", appBundleId: "ai.nimi.apps.io.github.nimiplatform.everyone-can-use-english",
    appVersion: pkg.version, icon: path.resolve(mac ? "enjoy/assets/icon.icns" : "enjoy/assets/icon.ico"),
    electronVersion: pkg.devDependencies.electron, platform: process.platform, arch: process.arch,
    asar: { unpack: "**/*.{node,dylib,dll}", unpackDir: "{dist-electron/lib,node_modules/{ffmpeg-static,@andrkrn/ffprobe-static,onnxruntime-node}}" },
    ...(mac ? { extraResource: [resources], osxSign: {
      identity: "-", identityValidation: false, preAutoEntitlements: false, preEmbedProvisioningProfile: false,
      strictVerify: true, continueOnError: false,
      optionsForFile: () => ({ entitlements: [], hardenedRuntime: false, timestamp: "none" }),
    }} : {}),
    prune: false,
  });
  const archive = mac ? path.join(output, "Enjoy.app/Contents/Resources/app.asar") : path.join(output, "resources/app.asar");
  // The packaged Electron resolver must see dependencies from the same physical
  // owners as production. A pnpm store link that only worked in staging fails here.
  execFileSync(createRequire(import.meta.url)("electron"), ["--input-type=module", "-e", `
    import { createRequire } from "node:module";
    import path from "node:path";
    import fs from "node:fs";
    const root = process.argv[1];
    const from = owner => createRequire(path.join(root, "node_modules", owner, "package.json"));
    for (const [owner, dependency] of [
      ["@nimiplatform/sdk", "@protobuf-ts/runtime"], ["sequelize", "pg-connection-string"],
      ["umzug", "emittery"], ["echogarden", "@echogarden/wave-codec"],
    ]) from(owner).resolve(dependency);
    for (const filename of ["dist/renderer/index.html", "dist-electron/preload.cjs", "dist-electron/sqlite-worker.mjs"]) {
      fs.accessSync(path.join(root, filename));
    }
  `, archive], { stdio: "inherit", env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" } });
} finally { await rm(staging, { recursive: true, force: true }); }
