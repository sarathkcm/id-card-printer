export type PageSize = "A4" | "US_LETTER" | "A3";
export type PageOrientation = "portrait" | "landscape";
export type DocOrientation = "portrait" | "landscape";

export interface PageSizeDef {
  label: string;
  widthMM: number;
  heightMM: number;
}

export interface SizeMM {
  w: number;
  h: number;
}

export type DocCategory = "id_card" | "passport" | "full_page" | "custom";

/** Document types in config/document-kinds.json. */
export type DocKind =
  | "national_id"
  | "driving_licence"
  | "voter_id"
  | "health_card"
  | "tax_card"
  | "residence_permit"
  | "pension_card"
  | "student_id"
  | "employee_id"
  | "ration_card"
  | "bank_card"
  | "passport_card"
  | "passport_page"
  | "full_page"
  | "other";

/** Translations keyed by language code from config/languages.json. */
export type LocalizedNames = Partial<Record<string, string>> & { en: string };

export interface DocPreset {
  id: string;
  name: string;
  category: DocCategory;
  /** Set on catalogue entries: the kind of document and its ISO 3166-1 country or region. */
  kind?: DocKind;
  country?: string | null;
  nativeName?: string;
  /** Names for this document that override the kind and country names. */
  names?: LocalizedNames;
  /** Short remark from the catalogue, such as "varies by state". */
  note?: string;
  /** Featured presets sort first; the rest follow by country and kind. */
  rank?: number;
  sizeMM: SizeMM;
  defaultSides: number;
  multiSide: boolean;
  /** Set on presets made from a saved custom-size template. */
  templateId?: string;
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
