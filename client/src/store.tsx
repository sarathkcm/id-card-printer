import { createContext, useContext, useCallback, useMemo, useRef, useState, ReactNode } from "react";
import type {
  AppState,
  LayoutState,
  DocPreset,
  DocOrientation,
  PageSize,
  PageOrientation,
  DocSide,
  SideEdit,
  SizeMM,
} from "./types";
import { CUSTOM_PRESET, DOC_PRESETS, defaultLayout, naturalOrientation, PAGE_SIZE_DEFS, resolveDocSize } from "./presets";
import { ID_DOCUMENTS, isKnownRegion, loadRegionPreference, saveRegionPreference } from "./catalogue";
import { mmToCssPx, mmToPt } from "./types";

type Store = AppState & {
  /** Highest step reached in this workflow; earlier steps stay clickable. */
  furthestStepIndex: number;
  /**
   * Country/region chosen for the document list: an ISO code, "all", or null
   * while nothing has been chosen yet (first launch). Kept on the device.
   */
  region: string | null;
  actions: {
    setStep: (step: AppState["step"]) => void;
    /** Chooses the country/region ("all" or an ISO code) and remembers it. */
    setRegion: (region: string) => void;
    setLayout: (patch: Partial<LayoutState>) => void;
    addSide: (side: Omit<DocSide, "id">) => void;
    updateSide: (id: string, patch: Partial<DocSide>) => void;
    removeSide: (id: string) => void;
    setActiveSide: (id: string | null) => void;
    updateSideEdit: (id: string, patch: Partial<SideEdit>) => void;
    autoArrange: () => void;
    clearSides: () => void;
    /** Chooses a preset, optionally with the custom size to use (for the Custom preset). */
    setPreset: (preset: DocPreset | null, customSizeMM?: SizeMM) => void;
    setDocOrientation: (orientation: DocOrientation) => void;
    setPageSize: (size: PageSize, orientation?: PageOrientation) => void;
    setPageOrientation: (orientation: PageOrientation) => void;
    setSamePage: (v: boolean) => void;
    setCutMarks: (v: boolean) => void;
    moveSideToPage: (id: string, pageIndex: number) => void;
    resetAll: () => void;
    nextStep: () => void;
    prevStep: () => void;
  };
};

const STEP_ORDER: AppState["step"][] = ["import", "edit", "layout", "preview", "print"];

export const ARRANGE_GAP_MM = 6;

/**
 * Place every side on the sheet(s), top-left to bottom-right, wrapping to a
 * new row and then a new page. Pure so callers can arrange with a preset that
 * has not been committed to state yet.
 */
export function arrangeSides(
  layout: LayoutState,
  presetOverride?: DocPreset | null
): DocSide[] {
  const preset = presetOverride === undefined ? layout.preset : presetOverride;
  if (!preset) return layout.sides;

  const page = PAGE_SIZE_DEFS[layout.pageSize];
  if (!page) return layout.sides;

  const effW = layout.pageOrientation === "landscape" ? page.heightMM : page.widthMM;
  const effH = layout.pageOrientation === "landscape" ? page.widthMM : page.heightMM;
  const { w: dw, h: dh } = resolveDocSize(layout, presetOverride);
  const margin = layout.marginMM;
  const gap = ARRANGE_GAP_MM;

  let pageIdx = 0;
  let x = margin;
  let y = margin;
  let rowHeight = 0;

  return layout.sides.map((side, i) => {
    const w = side.rotated ? dh : dw;
    const h = side.rotated ? dw : dh;

    if (!layout.samePage) {
      return { ...side, pageIndex: i, xMM: margin, yMM: margin };
    }

    // Wrap to a new row when the card does not fit to the right.
    if (x > margin && x + w > effW - margin + 0.01) {
      x = margin;
      y += rowHeight + gap;
      rowHeight = 0;
    }
    // Wrap to a new page when the row does not fit below.
    if (y + h > effH - margin + 0.01) {
      pageIdx += 1;
      x = margin;
      y = margin;
      rowHeight = 0;
    }

    const placed = {
      ...side,
      pageIndex: pageIdx,
      xMM: round1(x),
      yMM: round1(y),
    };

    x += w + gap;
    rowHeight = Math.max(rowHeight, h);
    return placed;
  });
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

const AppContext = createContext<Store | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [step, setStepState] = useState<AppState["step"]>("import");
  const [furthestStepIndex, setFurthestStepIndex] = useState(0);
  const [layout, setLayoutState] = useState<LayoutState>(defaultLayout("A4", "portrait"));
  const [activeSideId, setActiveSideId] = useState<string | null>(null);
  const [region, setRegionState] = useState<string | null>(() => loadRegionPreference());
  const stepRef = useRef(step);
  stepRef.current = step;

  const setStep = useCallback((next: AppState["step"]) => {
    setStepState(next);
    const nextIdx = STEP_ORDER.indexOf(next);
    setFurthestStepIndex((current) => Math.max(current, nextIdx));
  }, []);

  const setLayout = useCallback((patch: Partial<LayoutState>) => {
    setLayoutState((prev) => {
      const next: LayoutState = { ...prev, ...patch };
      // Typed custom dimensions define their own orientation.
      if (patch.customSizeMM) {
        next.docOrientation = naturalOrientation(patch.customSizeMM);
      }
      return next;
    });
  }, []);

  const setPreset = useCallback((preset: DocPreset | null, customSizeMM?: SizeMM) => {
    setLayoutState((prev) => {
      // The custom size is set in the same update so the sides are arranged
      // for the new footprint, not the previous one.
      const nextCustom = customSizeMM ?? prev.customSizeMM;
      const baseSize = preset?.id === CUSTOM_PRESET.id ? nextCustom : preset?.sizeMM;
      const next: LayoutState = {
        ...prev,
        preset,
        customSizeMM: nextCustom,
        docOrientation: baseSize ? naturalOrientation(baseSize) : prev.docOrientation,
      };
      return { ...next, sides: arrangeSides(next, preset) };
    });
  }, []);

  const setRegion = useCallback(
    (next: string) => {
      const value = isKnownRegion(next) ? next : "all";
      if (region === null && value !== "all") {
        // The first region choice (on the Import page) also starts with that
        // region's main card, so the Layout step opens on the right document.
        // Later filter changes leave the selected document alone.
        const inRegion = ID_DOCUMENTS.filter((p) => p.country === value);
        const pick = inRegion.find((p) => p.category === "id_card") ?? inRegion[0];
        if (pick) setPreset(pick);
      }
      setRegionState(value);
      saveRegionPreference(value);
    },
    [region, setPreset]
  );

  const setDocOrientation = useCallback((orientation: DocOrientation) => {
    setLayoutState((prev) => {
      const customSizeMM =
        prev.preset?.id === CUSTOM_PRESET.id
          ? naturalOrientation(prev.customSizeMM) === orientation
            ? prev.customSizeMM
            : { w: prev.customSizeMM.h, h: prev.customSizeMM.w }
          : prev.customSizeMM;
      const next: LayoutState = { ...prev, docOrientation: orientation, customSizeMM };
      return { ...next, sides: arrangeSides(next) };
    });
  }, []);

  const setPageSize = useCallback((size: PageSize, orientation?: PageOrientation) => {
    setLayoutState((prev) => ({
      ...prev,
      pageSize: size,
      pageOrientation: orientation || prev.pageOrientation,
    }));
  }, []);

  const setPageOrientation = useCallback((orientation: PageOrientation) => {
    setLayoutState((prev) => ({ ...prev, pageOrientation: orientation }));
  }, []);

  const setSamePage = useCallback((v: boolean) => {
    setLayoutState((prev) => ({ ...prev, samePage: v }));
  }, []);

  const setCutMarks = useCallback((v: boolean) => {
    setLayoutState((prev) => ({ ...prev, showCutMarks: v }));
  }, []);

  const nextStep = useCallback(() => {
    const idx = STEP_ORDER.indexOf(stepRef.current);
    if (idx < STEP_ORDER.length - 1) setStep(STEP_ORDER[idx + 1]);
  }, [setStep]);

  const prevStep = useCallback(() => {
    const idx = STEP_ORDER.indexOf(stepRef.current);
    if (idx > 0) setStep(STEP_ORDER[idx - 1]);
  }, [setStep]);

  const addSide = useCallback((side: Omit<DocSide, "id">) => {
    const id = `${side.label}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const newSide: DocSide = {
      ...side,
      id,
      pageIndex: 0,
      xMM: 0,
      yMM: 0,
      rotated: false,
      edit: {
        crop: null,
        rotate: 0,
        flipH: false,
        flipV: false,
        brightness: 1,
        contrast: 1,
        deskew: 0,
      },
    };
    setLayoutState((prev) => ({ ...prev, sides: [...prev.sides, newSide] }));
    setActiveSideId(id);
  }, []);

  const updateSide = useCallback((id: string, patch: Partial<DocSide>) => {
    setLayoutState((prev) => ({
      ...prev,
      sides: prev.sides.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  }, []);

  const removeSide = useCallback((id: string) => {
    setLayoutState((prev) => ({ ...prev, sides: prev.sides.filter((s) => s.id !== id) }));
    setActiveSideId((current) => (current === id ? null : current));
  }, []);

  const updateSideEdit = useCallback((id: string, patch: Partial<SideEdit>) => {
    setLayoutState((prev) => ({
      ...prev,
      sides: prev.sides.map((s) =>
        s.id === id ? { ...s, edit: { ...s.edit, ...patch } } : s
      ),
    }));
  }, []);

  const clearSides = useCallback(() => {
    setLayoutState((prev) => ({ ...prev, sides: [] }));
    setActiveSideId(null);
  }, []);

  const resetAll = useCallback(() => {
    setLayoutState((prev) => {
      for (const side of prev.sides) {
        if (side.fileUrl?.startsWith("blob:") && typeof URL !== "undefined") {
          URL.revokeObjectURL(side.fileUrl);
        }
      }
      return defaultLayout();
    });
    setActiveSideId(null);
    setStepState("import");
    setFurthestStepIndex(0);
  }, []);

  const autoArrange = useCallback(() => {
    setLayoutState((prev) => ({ ...prev, sides: arrangeSides(prev) }));
  }, []);

  const moveSideToPage = useCallback((id: string, pageIndex: number) => {
    setLayoutState((prev) => ({
      ...prev,
      sides: prev.sides.map((s) =>
        s.id === id ? { ...s, pageIndex: Math.max(0, pageIndex) } : s
      ),
    }));
  }, []);

  const actions = useMemo(
    () => ({
      setStep,
      setRegion,
      setLayout,
      addSide,
      updateSide,
      removeSide,
      setActiveSide: setActiveSideId,
      updateSideEdit,
      autoArrange,
      clearSides,
      setPreset,
      setDocOrientation,
      setPageSize,
      setPageOrientation,
      setSamePage,
      setCutMarks,
      moveSideToPage,
      resetAll,
      nextStep,
      prevStep,
    }),
    [
      setRegion,
      setLayout,
      addSide,
      updateSide,
      removeSide,
      updateSideEdit,
      autoArrange,
      clearSides,
      setPreset,
      setDocOrientation,
      setPageSize,
      setPageOrientation,
      setSamePage,
      setCutMarks,
      moveSideToPage,
      resetAll,
      nextStep,
      prevStep,
    ]
  );

  const value = useMemo<Store>(
    () => ({ step, furthestStepIndex, activeSideId, layout, region, actions }),
    [step, furthestStepIndex, activeSideId, layout, region, actions]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}

export { PAGE_SIZE_DEFS, DOC_PRESETS, defaultLayout, resolveDocSize, naturalOrientation, mmToCssPx, mmToPt };
