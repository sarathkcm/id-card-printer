/**
 * Register the offline service worker.
 */

import { isTauri } from "./platform";

export function registerSW() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  // The desktop shell serves assets from its own protocol; a service worker is
  // neither needed nor reliable there.
  if (isTauri()) return;
  if (import.meta.env.DEV) return; // avoid caching the dev server
  const isLocalhost = location.hostname === "localhost" || location.hostname === "127.0.0.1";

  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((reg) => {
        if (isLocalhost) {
          console.log("[IDCardPrinter] SW registered:", reg.scope);
        }
      })
      .catch((err) => {
        if (isLocalhost) console.error("[IDCardPrinter] SW registration failed:", err);
      });
  });
}
