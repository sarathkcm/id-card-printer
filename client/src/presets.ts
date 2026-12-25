import type { DocPreset, PageSize, PageOrientation, LayoutState, DocOrientation, SizeMM } from "./types";
import { ID_DOCUMENTS } from "./catalogue";

/** ISO/IEC 7810 ID-1: the credit-card size shared by most ID cards. */
export const CR80: SizeMM = { w: 85.6, h: 53.98 };

export const PAGE_SIZES: Record<PageSize, { label: string; widthMM: number; heightMM: number }> = {
  A4: { label: "A4", widthMM: 210, heightMM: 297 },
  US_LETTER: { label: "US Letter", widthMM: 215.9, heightMM: 279.4 },
  A3: { label: "A3", widthMM: 297, heightMM: 420 },
};

export const PAGE_SIZE_DEFS: Record<PageSize, { label: string; widthMM: number; heightMM: number }> = PAGE_SIZES;

/** The "Custom size" choice; its dimensions come from layout.customSizeMM. */
export const CUSTOM_PRESET: DocPreset = {
  id: "custom",
  name: "Custom Size",
  category: "custom",
  rank: 1000,
  sizeMM: CR80,
  defaultSides: 2,
  multiSide: true,
};

/** Everything the picker can choose from: the documented sizes (featured first), not Custom. */
export const DOC_PRESETS: DocPreset[] = ID_DOCUMENTS;

export function getPreset(id: string): DocPreset | undefined {
  if (id === CUSTOM_PRESET.id) return CUSTOM_PRESET;
  return DOC_PRESETS.find((p) => p.id === id);
}

/** Natural orientation of a physical size: taller than wide means portrait. */
export function naturalOrientation(size: SizeMM): DocOrientation {
  return size.h > size.w ? "portrait" : "landscape";
}

/**
 * The document's printed footprint after custom size + orientation are applied.
 * Only the document changes orientation; the paper sheet is handled separately.
 */
export function resolveDocSize(
  layout: Pick<LayoutState, "customSizeMM" | "preset" | "docOrientation">,
  presetOverride?: DocPreset | null
): SizeMM {
  const preset = presetOverride === undefined ? layout.preset : presetOverride;
  const base = preset?.id === CUSTOM_PRESET.id ? layout.customSizeMM : (preset?.sizeMM ?? CR80);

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
    preset: DOC_PRESETS[0] ?? CUSTOM_PRESET,
    customSizeMM: { w: 85.6, h: 53.98 },
    docOrientation: naturalOrientation((DOC_PRESETS[0] ?? CUSTOM_PRESET).sizeMM),
    sides: [],
    marginMM: 10,
    samePage: true,
    showCutMarks: true,
  };
}
