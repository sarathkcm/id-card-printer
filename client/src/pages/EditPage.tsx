import { useCallback, useEffect } from "react";
import { useApp, resolveDocSize } from "../store";
import { CanvasEditor } from "../components/CanvasEditor";
import { ArrowLeft, Wand, RotateCw, ImageOff } from "lucide-react";
import { StepNav } from "../components/StepNav";
import type { SideEdit } from "../types";

export function EditPage() {
  const { layout, activeSideId, actions } = useApp();
  const side = layout.sides.find((s) => s.id === activeSideId) ?? layout.sides[0];
  const docSize = resolveDocSize(layout);

  useEffect(() => {
    if (!activeSideId && layout.sides.length > 0) {
      actions.setActiveSide(layout.sides[0].id);
    }
  }, [activeSideId, layout.sides, actions]);

  const onProcessed = useCallback(
    (dataUrl: string, w: number, h: number) => {
      if (!side) return;
      actions.updateSide(side.id, { processedUrl: dataUrl, pW: w, pH: h });
    },
    [actions, side]
  );

  const onEditChange = useCallback(
    (edit: SideEdit) => {
      if (!side) return;
      actions.updateSideEdit(side.id, edit);
    },
    [actions, side]
  );

  if (layout.sides.length === 0) {
    return (
      <div className="flex flex-col h-full bg-white min-h-0">
        <div className="flex-1 flex flex-col items-center justify-center gap-3 bg-slate-50 min-h-0">
          <ImageOff className="w-10 h-10 text-slate-300" />
          <div className="text-slate-600 font-medium">No document imported yet</div>
          <button
            onClick={() => actions.setStep("import")}
            className="text-xs px-3 py-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
          >
            Go to import
          </button>
        </div>
        <StepNav hideBack />
      </div>
    );
  }

  if (!side) {
    return (
      <div className="flex flex-col h-full items-center justify-center bg-slate-50 min-h-0">
        <div className="text-slate-500">No document side selected</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white min-h-0">
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-y-auto lg:overflow-hidden">
        {/* Editor */}
        <div className="flex-1 flex flex-col min-w-0 min-h-[480px] lg:min-h-0">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 truncate">{side.label}</div>
              <div className="text-xs text-slate-500 truncate">
                Edit side • {layout.preset?.name || "Document"}
              </div>
            </div>
            <button
              onClick={() => actions.setStep("import")}
              className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 shrink-0"
            >
              <ArrowLeft className="w-3 h-3" /> Back
            </button>
          </div>
          <div className="flex-1 min-h-0">
            <CanvasEditor
              key={side.id}
              src={side.fileUrl || side.processedUrl || ""}
              onProcessed={onProcessed}
              initialEdit={side.edit}
              onEditChange={onEditChange}
            />
          </div>
        </div>

        {/* Sidebar */}
        <aside className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-slate-200 bg-slate-50 flex flex-col shrink-0 min-h-0 overflow-y-auto no-scrollbar">
          {layout.sides.length > 1 && (
            <div className="p-3 border-b border-slate-200 shrink-0">
              <h2 className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Sides ({layout.sides.length})
              </h2>
              <div className="grid grid-cols-3 gap-2">
                {layout.sides.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => actions.setActiveSide(s.id)}
                    title={s.label}
                    className={`rounded-lg overflow-hidden border-2 bg-white aspect-[85.6/53.98] ${
                      s.id === side.id ? "border-indigo-500 ring-1 ring-indigo-200" : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <img
                      src={s.processedUrl || s.fileUrl}
                      alt={s.label}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="p-4 border-b border-slate-200 shrink-0">
            <h2 className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-3">
              Adjustments
            </h2>
            <div className="space-y-3">
              <div className="p-2 bg-white border border-slate-200 rounded">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                  <span className="flex items-center gap-1"><RotateCw className="w-3 h-3" /> Rotate</span>
                  <span className="font-mono">{side.edit.rotate}°</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="359"
                  step="1"
                  value={((side.edit.rotate % 360) + 360) % 360}
                  onChange={(e) => actions.updateSideEdit(side.id, { rotate: Number(e.target.value) })}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
              </div>
              <button
                onClick={async () => {
                  const img = new Image();
                  img.crossOrigin = "anonymous";
                  img.src = side.fileUrl || side.processedUrl || "";
                  await new Promise((resolve) => {
                    img.onload = resolve;
                    img.onerror = resolve;
                  });
                  const { estimateDeskew } = await import("../lib/canvas");
                  const angle = await estimateDeskew(img);
                  actions.updateSideEdit(side.id, { deskew: Math.round(angle * 2) / 2 });
                }}
                className="w-full flex items-center justify-center gap-2 px-2 py-1.5 text-xs border border-slate-300 rounded bg-white hover:bg-slate-50"
                title="Estimate tilt automatically"
              >
                <Wand className="w-3 h-3" /> Auto de-skew
              </button>
            </div>
          </div>

          <div className="p-4 border-b border-slate-200 shrink-0">
            <h2 className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
              Card size
            </h2>
            <p className="text-xs text-slate-500 mb-2">
              {docSize.w} × {docSize.h} mm · {layout.docOrientation}
            </p>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[10px] text-slate-500">Orientation</span>
              <div className="flex rounded-md border border-slate-300 overflow-hidden text-[10px]">
                <button
                  onClick={() => actions.setDocOrientation("portrait")}
                  className={`px-2 py-1 ${
                    layout.docOrientation === "portrait"
                      ? "bg-indigo-600 text-white"
                      : "bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  Portrait
                </button>
                <button
                  onClick={() => actions.setDocOrientation("landscape")}
                  className={`px-2 py-1 border-l border-slate-300 ${
                    layout.docOrientation === "landscape"
                      ? "bg-indigo-600 text-white"
                      : "bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  Landscape
                </button>
              </div>
            </div>
            <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-slate-600">
              <input
                type="checkbox"
                checked={layout.useCustom}
                onChange={(e) =>
                  actions.setLayout(
                    e.target.checked
                      ? {
                          useCustom: true,
                          customSizeMM: layout.useCustom
                            ? layout.customSizeMM
                            : (layout.preset?.sizeMM ?? { w: 85.6, h: 53.98 }),
                        }
                      : { useCustom: false }
                  )
                }
                className="rounded"
              />
              Custom dimensions
            </label>
            {layout.useCustom && (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className="text-[10px] text-slate-500">
                  Width (mm)
                  <input
                    type="number"
                    step="0.1"
                    value={layout.customSizeMM.w}
                    onChange={(e) =>
                      actions.setLayout({
                        customSizeMM: {
                          ...layout.customSizeMM,
                          w: Math.max(1, Number(e.target.value) || 1),
                        },
                      })
                    }
                    className="mt-1 w-full h-7 text-[11px] border border-slate-300 rounded px-1.5 bg-white"
                  />
                </label>
                <label className="text-[10px] text-slate-500">
                  Height (mm)
                  <input
                    type="number"
                    step="0.1"
                    value={layout.customSizeMM.h}
                    onChange={(e) =>
                      actions.setLayout({
                        customSizeMM: {
                          ...layout.customSizeMM,
                          h: Math.max(1, Number(e.target.value) || 1),
                        },
                      })
                    }
                    className="mt-1 w-full h-7 text-[11px] border border-slate-300 rounded px-1.5 bg-white"
                  />
                </label>
              </div>
            )}
          </div>

          <div className="p-4">
            <div className="text-xs text-slate-400 leading-relaxed">
              Crop tightly to the document edges so the printed size matches the original.
              Use <strong>Layout</strong> to place every side on the sheet.
            </div>
          </div>
        </aside>
      </div>
      <StepNav />
    </div>
  );
}
