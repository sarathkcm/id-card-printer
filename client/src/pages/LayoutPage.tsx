import { useEffect, useRef } from "react";
import { useApp, PAGE_SIZE_DEFS } from "../store";
import { PresetPicker } from "../components/PresetPicker";
import { PagePicker } from "../components/PagePicker";
import { LayoutComposer } from "../components/LayoutComposer";
import { ArrowLeft, Wand2 } from "lucide-react";
import { StepNav } from "../components/StepNav";
import type { DocPreset, SizeMM } from "../types";

export function LayoutPage() {
  const { layout, actions } = useApp();
  const arrangedOnce = useRef(false);

  // First visit: spread out imported sides that are all stacked at 0,0.
  useEffect(() => {
    if (arrangedOnce.current) return;
    arrangedOnce.current = true;
    if (layout.sides.length === 0) return;
    const stacked = layout.sides.every((s) => s.xMM === 0 && s.yMM === 0);
    if (stacked) actions.autoArrange();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pageDef = PAGE_SIZE_DEFS[layout.pageSize];
  const isLandscape = layout.pageOrientation === "landscape";
  const effW = isLandscape ? pageDef.heightMM : pageDef.widthMM;
  const effH = isLandscape ? pageDef.widthMM : pageDef.heightMM;

  return (
    <div className="flex flex-col h-full bg-white min-h-0">
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* Left controls */}
        <div className="w-full lg:w-96 border-b lg:border-b-0 lg:border-r border-slate-200 bg-white flex flex-col overflow-y-auto no-scrollbar shrink-0 min-h-0 max-h-[42%] lg:max-h-none">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between shrink-0">
            <div>
              <div className="text-sm font-semibold text-slate-900">Layout</div>
              <div className="text-xs text-slate-500">Arrange sides on the sheet</div>
            </div>
            <button
              onClick={() => actions.prevStep()}
              className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 shrink-0"
            >
              <ArrowLeft className="w-3 h-3" /> Back
            </button>
          </div>
          <PresetPicker onSelect={(p: DocPreset, customSizeMM?: SizeMM) => actions.setPreset(p, customSizeMM)} />
          <PagePicker />
        </div>

        {/* Right: composer */}
        <div className="flex-1 min-w-0 flex flex-col min-h-0">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0 gap-2">
            <div className="text-xs sm:text-sm font-semibold text-slate-700 truncate">
              Sheet: {pageDef.label} • {effW} × {effH} mm ({layout.pageOrientation})
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <label className="text-xs text-slate-600 flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isLandscape}
                  onChange={(e) => actions.setPageOrientation(e.target.checked ? "landscape" : "portrait")}
                  className="rounded"
                />
                Landscape
              </label>
              <button
                onClick={actions.autoArrange}
                disabled={layout.sides.length === 0}
                className="flex items-center gap-1.5 px-2 py-1.5 text-xs border border-slate-300 rounded hover:bg-white disabled:opacity-40"
                title="Place all sides automatically"
              >
                <Wand2 className="w-3 h-3" /> Auto-arrange
              </button>
            </div>
          </div>
          <div className="flex-1 min-h-0 p-3 sm:p-4">
            <LayoutComposer />
          </div>
        </div>
      </div>
      <StepNav />
    </div>
  );
}
