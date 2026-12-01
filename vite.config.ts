import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// Tauri sets these while running/building the desktop shell.
const tauriPlatform = process.env.TAURI_ENV_PLATFORM;
const tauriTarget = tauriPlatform === "windows" ? "chrome105" : "safari13";

export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./client/src"),
    },
  },
  envPrefix: ["VITE_", "TAURI_ENV_*"],
  build: {
    outDir: "dist",
    sourcemap: true,
    target: tauriPlatform ? tauriTarget : "modules",
  },
  server: {
    port: 5173,
    strictPort: true,
    watch: {
      ignored: ["**/src-tauri/**"],
    },
  },
});
