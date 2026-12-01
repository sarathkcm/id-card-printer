export type PageSize = "A4" | "US_LETTER" | "A3";
export type PageOrientation = "portrait" | "landscape";
export type DocOrientation = "portrait" | "landscape";

export interface PageSizeDef {
  label: string;
  widthMM: number;
  heightMM: number;
}

export interface DocPreset {
  id: string;
  name: string;
  category: "id_card" | "passport" | "full_page" | "custom";
  rank: number;
  sizeMM: { w: number; h: number };
  defaultSides: number;
  multiSide: boolean;
}

export interface SideEdit {
  crop: { x: number; y: number; w: number; h: number; unit: "px" } | null;
  rotate: number;
  flipH: boolean;
  flipV: boolean;
  brightness: number;
  contrast: number;
  deskew: number;
}

export interface DocSide {
  id: string;
  label: string;
  file?: File;
  fileUrl?: string;
  processedUrl?: string;
  pW?: number;
  pH?: number;
  pageIndex: number;
  xMM: number;
  yMM: number;
  rotated: boolean;
  edit: SideEdit;
}

export interface LayoutState {
  pageSize: PageSize;
  pageOrientation: PageOrientation;
  preset: DocPreset | null;
  customSizeMM: { w: number; h: number };
  useCustom: boolean;
  /** Orientation of the document itself (swaps its width/height, not the sheet). */
  docOrientation: DocOrientation;
  sides: DocSide[];
  marginMM: number;
  samePage: boolean;
  showCutMarks: boolean;
}

export interface AppState {
  step: "import" | "edit" | "layout" | "preview" | "print";
  activeSideId: string | null;
  layout: LayoutState;
}

export const MM_PER_INCH = 25.4;
export const CSS_DPI = 96;
export function mmToCssPx(mm: number): number {
  return (mm / MM_PER_INCH) * CSS_DPI;
}
export function cssPxToMM(px: number): number {
  return (px / CSS_DPI) * MM_PER_INCH;
}
export function mmToPt(mm: number): number {
  return (mm / MM_PER_INCH) * 72;
}
