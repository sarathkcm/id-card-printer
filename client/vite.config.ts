import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

const tauriPlatform = process.env.TAURI_ENV_PLATFORM;
const tauriTarget = tauriPlatform === "windows" ? "chrome105" : "safari13";

export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@shared": path.resolve(__dirname, "../shared"),
    },
  },
  envPrefix: ["VITE_", "TAURI_ENV_*"],
  build: {
    outDir: "dist",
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
