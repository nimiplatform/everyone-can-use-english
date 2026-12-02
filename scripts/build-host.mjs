import path from "node:path";
import { cp, mkdir } from "node:fs/promises";
import { build } from "esbuild";
import pkg from "../package.json" with { type: "json" };

const out = "dist-electron";
await mkdir(out, { recursive: true });
await build({
  entryPoints: { main: "enjoy/src/main.ts", host: "enjoy/src/host.ts" }, outdir: out,
  platform: "node", target: "node24", format: "esm", bundle: true,
  external: ["electron", "./host.js", ...Object.keys(pkg.dependencies)],
  alias: { "@": path.resolve("enjoy/src"), "@main": path.resolve("enjoy/src/main") },
  tsconfig: "enjoy/tsconfig.json",
  define: { __NIMI_ELECTRON_PRODUCTION__: String(process.argv.includes("--production")) },
  plugins: [{ name: "enjoy-deferred-host", setup(builder) {
    builder.onResolve({ filter: /^\.\/main\/host\.js$/ }, () => ({ path: "./host.js", external: true }));
  } }],
  banner: { js: 'import { createRequire as createNodeRequire } from "node:module"; const require = createNodeRequire(import.meta.url);' },
});
await build({
  entryPoints: ["enjoy/src/preload.ts"], outfile: path.join(out, "preload.cjs"),
  platform: "node", target: "node24", format: "cjs", bundle: true, external: ["electron"],
});
for (const [source, destination] of [
  ["enjoy/src/main/db/sqlite-worker.mjs", "sqlite-worker.mjs"],
  ["enjoy/src/main/db/migrations", "migrations"], ["enjoy/samples", "samples"],
  ["enjoy/lib/dictionaries", "lib/dictionaries"], ["enjoy/lib/youtubedr/" + process.arch + "/" + process.platform, "lib/youtubedr"],
]) await cp(source, path.join(out, destination), { recursive: true });
