/**
 * PDF import using pdf.js (client-side, offline).
 * Renders each page to a PNG data URL for editing.
 */

import * as pdfjsLib from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

// Bundle the worker with the app so its version always matches pdf.js.
pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

export interface PdfPage {
  pageIndex: number;
  dataUrl: string;
  width: number;
  height: number;
}

export async function pdfToImages(file: File, maxPages: number = 50): Promise<PdfPage[]> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
  const total = Math.min(pdf.numPages, maxPages);
  const results: PdfPage[] = [];
  const scale = 2;

  for (let i = 1; i <= total; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas is not supported in this browser");
    }
    // Use the print intent: it renders deterministically without relying on
    // requestAnimationFrame, which browsers throttle in background tabs.
    await page.render({ canvasContext: ctx, viewport, intent: "print" }).promise;
    results.push({
      pageIndex: i - 1,
      dataUrl: canvas.toDataURL("image/png", 1.0),
      width: canvas.width,
      height: canvas.height,
    });
  }

  try {
    await pdf.destroy();
  } catch {
    // ignore
  }
  return results;
}
