/**
 * PDF import using pdf.js (client-side, offline).
 * Renders each page to a PNG data URL for editing.
 *
 * Many official documents download as password-protected PDFs (e-Aadhaar,
 * e-PAN and similar). pdf.js refuses to open those until it is given the
 * right password, so opening goes through a caller-supplied password prompt.
 * The password lives only in memory for the duration of the import.
 */

import * as pdfjsLib from "pdfjs-dist";
import type { PDFDocumentProxy } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

// Bundle the worker with the app so its version always matches pdf.js.
pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

export interface PdfPage {
  pageIndex: number;
  dataUrl: string;
  width: number;
  height: number;
}

/** Why an encrypted PDF could not be opened. */
export type PdfOpenFailure = "password-required" | "cancelled";

export class PdfOpenError extends Error {
  constructor(readonly reason: PdfOpenFailure) {
    super(reason === "cancelled" ? "Password prompt was cancelled" : "PDF requires a password");
    this.name = "PdfOpenError";
  }
}

export interface PasswordPrompt {
  fileName: string;
  /**
   * Tries a password. Resolves false when pdf.js rejects it, so the prompt can
   * show an error and stay open. Any other failure is thrown to the caller.
   */
  verify: (password: string) => Promise<boolean>;
}

/**
 * Asks the user to unlock a file. Resolves with the accepted password, or with
 * null when the user gives up (the file is then skipped).
 */
export type PasswordRequester = (prompt: PasswordPrompt) => Promise<string | null>;

export interface PdfImportOptions {
  maxPages?: number;
  /** Without it, an encrypted PDF fails with PdfOpenError("password-required"). */
  requestPassword?: PasswordRequester;
}

/** pdf.js reports a missing or wrong password through this error name. */
function isPasswordError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    (err as { name?: string }).name === "PasswordException"
  );
}

async function openPdf(file: File, requestPassword?: PasswordRequester): Promise<PDFDocumentProxy> {
  // pdf.js transfers the bytes to its worker, which empties the original
  // buffer, so every attempt reads the file again. Each attempt also has its
  // own loading task and worker, which must be released when it fails.
  const attempt = async (password?: string): Promise<PDFDocumentProxy | null> => {
    const task = pdfjsLib.getDocument({
      data: new Uint8Array(await file.arrayBuffer()),
      password,
    });
    try {
      return await task.promise;
    } catch (err) {
      await task.destroy().catch(() => undefined);
      if (isPasswordError(err)) return null;
      throw err;
    }
  };

  const opened = await attempt();
  if (opened) return opened;

  let unlocked: PDFDocumentProxy | null = null;
  const password = await requestPassword?.({
    fileName: file.name,
    verify: async (candidate) => {
      unlocked = await attempt(candidate);
      return unlocked !== null;
    },
  });
  if (!unlocked) {
    throw new PdfOpenError(password ? "password-required" : "cancelled");
  }
  return unlocked;
}

export async function pdfToImages(
  file: File,
  { maxPages = 50, requestPassword }: PdfImportOptions = {}
): Promise<PdfPage[]> {
  const pdf = await openPdf(file, requestPassword);
  try {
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
    return results;
  } finally {
    // Release the document and its worker, even if a page failed to render.
    await pdf.destroy().catch(() => undefined);
  }
}
