import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import path from "path";

// Tauri sets these while running/building the desktop shell.
const tauriPlatform = process.env.TAURI_ENV_PLATFORM;
const tauriTarget = tauriPlatform === "windows" ? "chrome105" : "safari13";

// Shown in the app's Help & about dialog; read from package.json so it is
// never changed in two places.
const pkg = JSON.parse(readFileSync(path.resolve(__dirname, "package.json"), "utf8")) as { version: string };

export default defineConfig({
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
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
