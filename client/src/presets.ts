import type { DocPreset, PageSize, PageOrientation, LayoutState, DocOrientation } from "./types";

const CR80 = { w: 85.6, h: 53.98 };
const CR80_PORTRAIT = { w: CR80.h, h: CR80.w };

export const PAGE_SIZES: Record<PageSize, { label: string; widthMM: number; heightMM: number }> = {
  A4: { label: "A4", widthMM: 210, heightMM: 297 },
  US_LETTER: { label: "US Letter", widthMM: 215.9, heightMM: 279.4 },
  A3: { label: "A3", widthMM: 297, heightMM: 420 },
};

export const PAGE_SIZE_DEFS: Record<PageSize, { label: string; widthMM: number; heightMM: number }> = PAGE_SIZES;

const PRESETS: DocPreset[] = [
  { id: "aadhaar", name: "Aadhaar Card", category: "id_card", rank: 1, sizeMM: CR80, defaultSides: 2, multiSide: true },
  { id: "pan", name: "PAN Card", category: "id_card", rank: 2, sizeMM: CR80, defaultSides: 2, multiSide: true },
  { id: "voter_id", name: "Voter ID / EPIC Card", category: "id_card", rank: 3, sizeMM: CR80_PORTRAIT, defaultSides: 2, multiSide: true },
  { id: "driving_licence", name: "Driving Licence (Smart Card)", category: "id_card", rank: 4, sizeMM: CR80, defaultSides: 2, multiSide: true },
  { id: "passport", name: "Passport (Details Page)", category: "passport", rank: 5, sizeMM: { w: 88, h: 125 }, defaultSides: 1, multiSide: false },
  { id: "ayushman", name: "Ayushman Bharat / ABHA Card", category: "id_card", rank: 6, sizeMM: CR80, defaultSides: 2, multiSide: true },
  { id: "ration_card", name: "Ration Card (NFSA)", category: "id_card", rank: 7, sizeMM: { w: 105, h: 148 }, defaultSides: 2, multiSide: true },
  { id: "pensioner", name: "Pensioner / Senior Citizen Card", category: "id_card", rank: 8, sizeMM: CR80, defaultSides: 2, multiSide: true },
  { id: "institution_id", name: "School / College / Employee ID Card", category: "id_card", rank: 9, sizeMM: CR80, defaultSides: 2, multiSide: true },
  { id: "credit_card", name: "Generic Credit Card (CR80)", category: "id_card", rank: 9.5, sizeMM: CR80, defaultSides: 2, multiSide: true },
  { id: "full_page", name: "Full Page Document (Certificates)", category: "full_page", rank: 10, sizeMM: { w: 210, h: 297 }, defaultSides: 1, multiSide: false },
  { id: "custom", name: "Custom Size", category: "custom", rank: 99, sizeMM: CR80, defaultSides: 2, multiSide: true },
];

export const DOC_PRESETS: DocPreset[] = PRESETS.sort((a, b) => a.rank - b.rank);

export function getPreset(id: string): DocPreset | undefined {
  return DOC_PRESETS.find((p) => p.id === id);
}

/** Natural orientation of a physical size: taller than wide means portrait. */
export function naturalOrientation(size: { w: number; h: number }): DocOrientation {
  return size.h > size.w ? "portrait" : "landscape";
}

/**
 * The document's printed footprint after custom size + orientation are applied.
 * Only the document changes orientation; the paper sheet is handled separately.
 */
export function resolveDocSize(
  layout: Pick<LayoutState, "useCustom" | "customSizeMM" | "preset" | "docOrientation">,
  presetOverride?: DocPreset | null
): { w: number; h: number } {
  const preset = presetOverride === undefined ? layout.preset : presetOverride;
  const base = layout.useCustom
    ? layout.customSizeMM
    : (preset?.sizeMM ?? { w: CR80.w, h: CR80.h });

  if (base.w === base.h) return { w: base.w, h: base.h };
  const wantsPortrait = layout.docOrientation === "portrait";
  const isPortrait = base.h > base.w;
  return wantsPortrait === isPortrait
    ? { w: base.w, h: base.h }
    : { w: base.h, h: base.w };
}

export function defaultLayout(pageSize: PageSize = "A4", orientation: PageOrientation = "portrait"): LayoutState {
  return {
    pageSize,
    pageOrientation: orientation,
    preset: DOC_PRESETS[0],
    customSizeMM: { w: 85.6, h: 53.98 },
    useCustom: false,
    docOrientation: naturalOrientation(DOC_PRESETS[0].sizeMM),
    sides: [],
    marginMM: 10,
    samePage: true,
    showCutMarks: true,
  };
}
