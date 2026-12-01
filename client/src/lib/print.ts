import { isTauri } from "./platform";

/**
 * Open the print dialog.
 *
 * Browsers use window.print(). The Tauri webviews (WKWebView and WebKitGTK)
 * ignore it, so the desktop shell calls the native webview print operation
 * through a Rust command.
 */
export async function printDocument(): Promise<void> {
  if (isTauri()) {
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke("print_window");
      return;
    } catch (err) {
      console.warn("Native print failed, falling back to window.print()", err);
    }
  }
  window.print();
}
