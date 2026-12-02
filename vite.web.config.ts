import { defineConfig, loadEnv, mergeConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { nimiWebViteConfig } from "@nimiplatform/app-tools/web";
import path from "node:path";

const root = import.meta.dirname;
export default defineConfig(({ mode, command }) => mergeConfig({
  root, cacheDir: "node_modules/.vite-enjoy-web", plugins: [react(), tailwind()],
  resolve: { dedupe: ["react", "react-dom"], alias: { "@": path.join(root, "enjoy/src") } },
  build: { outDir: "dist-web" },
}, nimiWebViteConfig({ root, env: { ...loadEnv(mode,root,""), ...process.env }, credentialMode:"same-origin-cookie", serve: command === "serve", release: mode === "web-release" })));
