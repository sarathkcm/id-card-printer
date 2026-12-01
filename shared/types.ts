export type PageSize = "A4" | "US_LETTER" | "A3";

export interface PageSizeDef {
  label: string;
  widthMM: number;
  heightMM: number;
  aspect: "portrait" | "landscape";
}

export interface DocPreset {
  id: string;
  name: string;
  category: "id_card" | "passport" | "full_page" | "custom";
  rank: number;
  /** Physical size of ONE side of the document (mm) */
  sizeMM: { w: number; h: number };
  /** Number of sides this document typically has */
  defaultSides: number;
  /** Whether the user can place multiple sides on one page */
  multiSide: boolean;
  /** Suggested arrangement hints per page size */
  hints: Record<PageSize, { note: string }>;
}

export interface DocSide {
  id: string; // e.g. "front", "back"
  label: string;
  file?: File;
  fileUrl?: string; // object URL or data URL
  pageIndex?: number; // which output page this side lands on
  xMM: number; // position on page (mm)
  yMM: number;
  rotated: boolean; // swap w/h for landscape placement
  /** Edit state for this side */
  edit: SideEdit;
}

export interface SideEdit {
  crop: { x: number; y: number; w: number; h: number; unit: "px" | "mm" } | null;
  rotate: number; // degrees
  flipH: boolean;
  flipV: boolean;
  brightness: number; // 0..2, default 1
  contrast: number; // 0..2, default 1
  deskew: number; // degrees, manual
  autoDeskew: boolean;
}

export interface LayoutState {
  pageSize: PageSize;
  unit: "mm";
  preset: DocPreset | null;
  customSizeMM: { w: number; h: number };
  useCustom: boolean;
  sides: DocSide[];
  marginMM: number; // outer margin applied to whole page
  samePage: boolean; // put all sides on one page if possible
  showCutMarks: boolean;
  scalePercent: number; // locked to 100 for exact print
}

export interface PrintJob {
  id: string;
  createdAt: number;
  layout: LayoutState;
  pages: PrintPage[];
}

export interface PrintPage {
  index: number;
  pageSize: PageSizeDef;
  sides: DocSide[]; // sides placed on this page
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
