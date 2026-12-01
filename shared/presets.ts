import type { DocPreset, PageSize } from "./types";

const CR80 = { w: 85.6, h: 53.98 }; // ID-1 / credit card

export const PAGE_SIZES: Record<PageSize, { label: string; widthMM: number; heightMM: number }> = {
  A4: { label: "A4", widthMM: 210, heightMM: 297 },
  US_LETTER: { label: "US Letter", widthMM: 215.9, heightMM: 279.4 },
  A3: { label: "A3", widthMM: 297, heightMM: 420 },
};

export const DOC_PRESETS: DocPreset[] = [
  {
    id: "aadhaar",
    name: "Aadhaar Card",
    category: "id_card",
    rank: 1,
    sizeMM: CR80,
    defaultSides: 2,
    multiSide: true,
    hints: {
      A4: { note: "Front + Back fit on one A4 with margins" },
      US_LETTER: { note: "Front + Back fit on one Letter page" },
      A3: { note: "Room for multiple copies on A3" },
    },
  },
  {
    id: "pan",
    name: "PAN Card",
    category: "id_card",
    rank: 2,
    sizeMM: CR80,
    defaultSides: 2,
    multiSide: true,
    hints: {
      A4: { note: "Front + Back on one page" },
      US_LETTER: { note: "Front + Back on one page" },
      A3: { note: "Multiple copies per page" },
    },
  },
  {
    id: "voter_id",
    name: "Voter ID / EPIC Card",
    category: "id_card",
    rank: 3,
    sizeMM: CR80,
    defaultSides: 2,
    multiSide: true,
    hints: {
      A4: { note: "Front + Back on one page" },
      US_LETTER: { note: "Front + Back on one page" },
      A3: { note: "Multiple copies per page" },
    },
  },
  {
    id: "driving_licence",
    name: "Driving Licence (Smart Card)",
    category: "id_card",
    rank: 4,
    sizeMM: CR80,
    defaultSides: 2,
    multiSide: true,
    hints: {
      A4: { note: "Front + Back on one page" },
      US_LETTER: { note: "Front + Back on one page" },
      A3: { note: "Multiple copies per page" },
    },
  },
  {
    id: "passport",
    name: "Passport (Personal Particulars Page)",
    category: "passport",
    rank: 5,
    sizeMM: { w: 88, h: 125 }, // closed booklet approx; personal page is smaller
    defaultSides: 1,
    multiSide: false,
    hints: {
      A4: { note: "Single visa / details page per sheet" },
      US_LETTER: { note: "Single page per sheet" },
      A3: { note: "Multiple pages per sheet" },
    },
  },
  {
    id: "ayushman",
    name: "Ayushman Bharat / ABHA Health Card",
    category: "id_card",
    rank: 6,
    sizeMM: CR80,
    defaultSides: 2,
    multiSide: true,
    hints: {
      A4: { note: "Front + Back on one page" },
      US_LETTER: { note: "Front + Back on one page" },
      A3: { note: "Multiple copies per page" },
    },
  },
  {
    id: "ration_card",
    name: "Ration Card (NFSA)",
    category: "id_card",
    rank: 7,
    sizeMM: { w: 105, h: 148 }, // A6-ish, varies by state
    defaultSides: 2,
    multiSide: true,
    hints: {
      A4: { note: "Two-up possible on A4" },
      US_LETTER: { note: "Two-up possible on Letter" },
      A3: { note: "Four-up possible on A3" },
    },
  },
  {
    id: "pensioner",
    name: "Pensioner / Senior Citizen Card",
    category: "id_card",
    rank: 8,
    sizeMM: CR80,
    defaultSides: 2,
    multiSide: true,
    hints: {
      A4: { note: "Front + Back on one page" },
      US_LETTER: { note: "Front + Back on one page" },
      A3: { note: "Multiple copies per page" },
    },
  },
  {
    id: "institution_id",
    name: "School / College / Employee ID Card",
    category: "id_card",
    rank: 9,
    sizeMM: CR80,
    defaultSides: 2,
    multiSide: true,
    hints: {
      A4: { note: "Front + Back on one page" },
      US_LETTER: { note: "Front + Back on one page" },
      A3: { note: "Multiple copies per page" },
    },
  },
  {
    id: "full_page",
    name: "Full Page Document (Certificates, Marks Sheets, etc.)",
    category: "full_page",
    rank: 10,
    sizeMM: { w: 210, h: 297 }, // matches A4
    defaultSides: 1,
    multiSide: false,
    hints: {
      A4: { note: "Fills entire A4 page" },
      US_LETTER: { note: "Fills entire Letter page" },
      A3: { note: "Centered on A3 page" },
    },
  },
  {
    id: "custom",
    name: "Custom Size",
    category: "custom",
    rank: 99,
    sizeMM: { w: 85.6, h: 53.98 },
    defaultSides: 2,
    multiSide: true,
    hints: {
      A4: { note: "Enter your own width & height" },
      US_LETTER: { note: "Enter your own width & height" },
      A3: { note: "Enter your own width & height" },
    },
  },
].sort((a, b) => a.rank - b.rank);

export function getPreset(id: string): DocPreset | undefined {
  return DOC_PRESETS.find((p) => p.id === id);
}

export function defaultLayout(pageSize: PageSize = "A4"): LayoutState {
  return {
    pageSize,
    unit: "mm",
    preset: DOC_PRESETS[0],
    customSizeMM: { w: 85.6, h: 53.98 },
    useCustom: false,
    sides: [],
    marginMM: 10,
    samePage: true,
    showCutMarks: true,
    scalePercent: 100,
  };
}

import type { LayoutState } from "./types";
