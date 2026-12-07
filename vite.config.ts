import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  publicDir: "content",
  plugins: [react()],
  build: {
    modulePreload: {
      polyfill: false,
    },
    sourcemap: false,
    outDir: "dist",
  },
});
