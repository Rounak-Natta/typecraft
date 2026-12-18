import { defineConfig } from "vite";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  plugins: [tailwind()],
  assetsInclude: ["**/*.pcm"],
  optimizeDeps: { entries: ["index.html"] },
  build: { assetsInlineLimit: 100000 },
  server: { proxy: { "/api": "http://localhost:3000" } },
});
