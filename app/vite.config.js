import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    svelte(),
    // Keeps the app itself on the device, so that it also starts without a signal.
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: false, // main.js does that, and not on Android
      workbox: { globPatterns: ["**/*.{js,css,html,svg,wasm}"] },
      manifest: {
        name: "Field sales",
        short_name: "Sales",
        display: "standalone",
        background_color: "#ffffff",
        theme_color: "#7a4a21",
        icons: [{ src: "/favicon.svg", sizes: "any", type: "image/svg+xml" }],
      },
    }),
  ],
  optimizeDeps: { exclude: ["@sqlite.org/sqlite-wasm"] },
  worker: { format: "es" },
});
