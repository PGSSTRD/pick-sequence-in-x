import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const languageContent = readFileSync(
  new URL("./content/lang/english/pick_sequence.json", import.meta.url),
);

function offlineLanguagePack(): Plugin {
  return {
    name: "offline-language-pack",
    configureServer(server) {
      server.middlewares.use("/lang/english/pick_sequence.json", (_request, response) => {
        response.statusCode = 200;
        response.setHeader("Content-Type", "application/json; charset=utf-8");
        response.end(languageContent);
      });
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "lang/english/pick_sequence.json",
        source: languageContent,
      });
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [react(), offlineLanguagePack()],
  build: {
    modulePreload: {
      polyfill: false,
    },
    sourcemap: false,
    outDir: "dist",
  },
});
