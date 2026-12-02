import path from "node:path";
import { cp } from "node:fs/promises";
import { createRequire } from "node:module";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
const root = path.resolve(import.meta.dirname, "enjoy");
const requireEnjoy = createRequire(path.join(root, "package.json"));
const enjoyCss = {
  name: "enjoy-upstream-styles",
  enforce: "pre" as const,
  async transform(css: string, id: string) {
    if (id !== path.join(root, "src/index.css")) return;
    const result = await requireEnjoy("postcss")([
      requireEnjoy("tailwindcss")({ ...requireEnjoy("./tailwind.config.cjs"), content: [path.join(root, "src/renderer/**/*.{ts,tsx}")] }),
      requireEnjoy("autoprefixer")(),
    ]).process(css, { from: id });
    const layer = requireEnjoy("postcss").atRule({ name: "layer", params: "enjoy-upstream" });
    for (const node of [...result.root.nodes]) {
      if (node.type !== "atrule" || node.name !== "import") layer.append(node);
    }
    result.root.append(layer);
    return result.root.toString();
  },
};
export default defineConfig({
  root, base: "./", plugins: [enjoyCss, react(), tailwind(), { name: "enjoy-media-assets", async writeBundle() { await cp(path.join(root,"assets"), path.resolve(root,"../dist/renderer/assets"), { recursive: true }); } }],
  server: { watch: { ignored: ["**/.nimi/local/**", "**/dist-electron/**"] } },
  resolve: { dedupe: ["react", "react-dom"], alias: {
    "@": path.join(root,"src"), "@renderer": path.join(root,"src/renderer"), "@commands": path.join(root,"src/commands"),
    "vendor/pdfjs": path.join(root,"node_modules/foliate-js/vendor/pdfjs"),
  } },
  css: { postcss: { plugins: [] } },
  build: { outDir: path.resolve(root,"../dist/renderer"), emptyOutDir: true },
});
