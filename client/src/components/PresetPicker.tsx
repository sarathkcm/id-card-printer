import { DOC_PRESETS, resolveDocSize } from "../presets";
import type { DocPreset } from "../types";
import { useApp } from "../store";
import { CreditCard, FileText, BookOpen } from "lucide-react";

function presetIcon(p: DocPreset) {
  if (p.category === "full_page") return <FileText className="w-7 h-7" />;
  if (p.category === "passport") return <BookOpen className="w-7 h-7" />;
  return <CreditCard className="w-7 h-7" />;
}

export function PresetPicker({ onSelect }: { onSelect: (p: DocPreset) => void }) {
  const { layout, actions } = useApp();
  const docSize = resolveDocSize(layout);

  return (
    <div className="no-print p-4 border-b border-slate-200 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wider">Document size</h2>
        <span className="text-xs text-slate-500">Exact printed size</span>
      </div>

      <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
        <div>
          <div className="text-xs font-semibold text-slate-800 font-mono">
            {docSize.w} × {docSize.h} mm
          </div>
          <div className="text-[10px] text-slate-500">
            {layout.docOrientation} · document footprint
          </div>
        </div>
        <div className="flex rounded-md border border-slate-300 overflow-hidden text-[10px] shrink-0">
          <button
            onClick={() => actions.setDocOrientation("portrait")}
            className={`px-2 py-1 ${
              layout.docOrientation === "portrait"
                ? "bg-indigo-600 text-white"
                : "bg-white text-slate-600 hover:bg-slate-100"
            }`}
            title="Swap the document to portrait (paper stays the same)"
          >
            Portrait
          </button>
          <button
            onClick={() => actions.setDocOrientation("landscape")}
            className={`px-2 py-1 border-l border-slate-300 ${
              layout.docOrientation === "landscape"
                ? "bg-indigo-600 text-white"
                : "bg-white text-slate-600 hover:bg-slate-100"
            }`}
            title="Swap the document to landscape (paper stays the same)"
          >
            Landscape
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
        {DOC_PRESETS.map((p) => {
          const active = layout.preset?.id === p.id && !layout.useCustom;
          return (
            <button
              key={p.id}
              onClick={() => onSelect(p)}
              className={`flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-xl border transition-all ${
                active
                  ? "border-indigo-600 bg-indigo-50 shadow-sm"
                  : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm"
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                  active ? "bg-indigo-100 text-indigo-600" : "bg-slate-100 text-slate-500"
                }`}
              >
                {presetIcon(p)}
              </div>
              <div className="text-[11px] font-medium text-slate-700 text-center leading-tight">{p.name}</div>
              <div className="text-[10px] text-slate-400 text-center">
                {p.id === "custom"
                  ? `${layout.customSizeMM.w} × ${layout.customSizeMM.h} mm`
                  : `${p.sizeMM.w} × ${p.sizeMM.h} mm`}
              </div>
            </button>
          );
        })}
      </div>

      <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
        <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-slate-600">
          <input
            type="checkbox"
            checked={layout.useCustom}
            onChange={(e) => {
              if (e.target.checked) {
                actions.setLayout({
                  useCustom: true,
                  customSizeMM: layout.useCustom
                    ? layout.customSizeMM
                    : (layout.preset?.sizeMM ?? { w: 85.6, h: 53.98 }),
                });
              } else {
                actions.setLayout({ useCustom: false });
              }
            }}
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
                min="1"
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
                min="1"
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
        <p className="text-[10px] text-slate-400 mt-2">
          Card size is used for every side. Crop photos tightly to the card edges.
        </p>
      </div>
    </div>
  );
}
