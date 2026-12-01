/**
 * PDF export using jsPDF (client-side, offline).
 * Produces a print-ready PDF at exact physical dimensions (mm).
 */

import { jsPDF } from "jspdf";
import type { LayoutState, DocSide } from "../types";
import { PAGE_SIZE_DEFS, resolveDocSize } from "../presets";
import { loadImage } from "./canvas";
import { saveFile } from "./save-file";

export interface PrintPage {
  index: number;
  pageSize: { label: string; widthMM: number; heightMM: number };
  sides: DocSide[];
}

export function buildPrintPages(layout: LayoutState): PrintPage[] {
  const pageDef = PAGE_SIZE_DEFS[layout.pageSize];
  const isLandscape = layout.pageOrientation === "landscape";
  const effW = isLandscape ? pageDef.heightMM : pageDef.widthMM;
  const effH = isLandscape ? pageDef.widthMM : pageDef.heightMM;

  const pages: PrintPage[] = [];
  const pageMap = new Map<number, DocSide[]>();

  for (const side of layout.sides) {
    const idx = Math.max(0, side.pageIndex ?? 0);
    if (!pageMap.has(idx)) pageMap.set(idx, []);
    pageMap.get(idx)!.push(side);
  }

  const maxIdx = pageMap.size ? Math.max(...pageMap.keys()) : 0;
  for (let i = 0; i <= maxIdx; i++) {
    pages.push({
      index: i,
      pageSize: { label: pageDef.label, widthMM: effW, heightMM: effH },
      sides: pageMap.get(i) || [],
    });
  }
  return pages;
}

/** Rotate a data URL image 90° clockwise, returning the new data URL. */
async function rotateDataUrl90(url: string): Promise<string> {
  const img = await loadImage(url);
  const canvas = document.createElement("canvas");
  canvas.width = img.height;
  canvas.height = img.width;
  const ctx = canvas.getContext("2d");
  if (!ctx) return url;
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(img, -img.width / 2, -img.height / 2);
  return canvas.toDataURL("image/png");
}

export async function exportPDF(layout: LayoutState, filename: string): Promise<void> {
  const pages = buildPrintPages(layout);
  const pageDef = PAGE_SIZE_DEFS[layout.pageSize];
  const isLandscape = layout.pageOrientation === "landscape";
  const effW = isLandscape ? pageDef.heightMM : pageDef.widthMM;
  const effH = isLandscape ? pageDef.widthMM : pageDef.heightMM;
  const def = resolveDocSize(layout);

  const pdf = new jsPDF({
    orientation: isLandscape ? "landscape" : "portrait",
    unit: "mm",
    format: [effW, effH],
    compress: true,
  });
  pdf.setProperties({ title: "Document Print", creator: "ID Card Printer" });

  for (const page of pages) {
    if (page.index > 0) {
      pdf.addPage([effW, effH], isLandscape ? "landscape" : "portrait");
    }

    for (const side of page.sides) {
      if (!side.processedUrl) continue;
      const boxW = side.rotated ? def.h : def.w;
      const boxH = side.rotated ? def.w : def.h;
      const image = side.rotated ? await rotateDataUrl90(side.processedUrl) : side.processedUrl;
      pdf.addImage(image, "PNG", side.xMM, side.yMM, boxW, boxH);
    }
  }

  await saveFile(pdf.output("blob"), filename, "PDF", "pdf");
}
