import { isTauri } from "./platform";

/**
 * Save a generated file.
 *
 * In a browser this is a normal download. In the Tauri desktop shell WKWebView
 * and WebKitGTK ignore blob downloads, so we use the native save dialog and
 * the fs plugin instead.
 */
export async function saveFile(
  blob: Blob,
  filename: string,
  filterName = "File",
  extension = "pdf"
): Promise<boolean> {
  if (isTauri()) {
    const [{ save }, { writeFile }] = await Promise.all([
      import("@tauri-apps/plugin-dialog"),
      import("@tauri-apps/plugin-fs"),
    ]);
    const path = await save({
      defaultPath: filename,
      filters: [{ name: filterName, extensions: [extension] }],
    });
    if (!path) return false;
    await writeFile(path, new Uint8Array(await blob.arrayBuffer()));
    return true;
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return true;
}
