import type { ReactNode } from "react";
import { PAGE_SIZE_DEFS } from "../store";
import { useApp } from "../store";
import { FileText, Layout, Maximize } from "lucide-react";

const pageIcon: Record<string, ReactNode> = {
  A4: <FileText className="w-6 h-6" />,
  US_LETTER: <Layout className="w-6 h-6" />,
  A3: <Maximize className="w-6 h-6" />,
};

export function PagePicker() {
  const { layout, actions } = useApp();

  return (
    <div className="no-print p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wider">Print sheet size</h2>
        <span className="text-xs text-slate-500">A4 / US Letter / A3</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {Object.entries(PAGE_SIZE_DEFS).map(([key, def]) => {
          const active = layout.pageSize === key;
          return (
            <button
              key={key}
              onClick={() => actions.setPageSize(key as any)}
              className={`flex flex-col items-center justify-center gap-2 p-3 rounded-xl border transition-all ${
                active
                  ? "border-indigo-600 bg-indigo-50 shadow-sm"
                  : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-md"
              }`}
            >
              <div className={`w-10 h-10 rounded flex items-center justify-center ${
                active ? "bg-indigo-100 text-indigo-600" : "bg-slate-100 text-slate-500"
              }`}>
                {pageIcon[key]}
              </div>
              <div className="text-xs font-medium text-slate-700">{def.label}</div>
              <div className="text-[10px] text-slate-400">{def.widthMM} × {def.heightMM} mm</div>
            </button>
          );
        })}
      </div>
      <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
        <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
          <span>Outer margin</span>
          <span>{layout.marginMM} mm</span>
        </div>
        <input
          type="range" min="5" max="30" step="1" value={layout.marginMM}
          onChange={(e) => actions.setLayout({ marginMM: Number(e.target.value) })}
          className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
        />
        <div className="mt-3 flex items-center gap-2">
          <input
            type="checkbox" checked={layout.samePage}
            onChange={(e) => actions.setSamePage(e.target.checked)}
            className="rounded-slate"
          />
          <label className="text-xs text-slate-600">Place all sides on one page (if they fit)</label>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <input
            type="checkbox" checked={layout.showCutMarks}
            onChange={(e) => actions.setCutMarks(e.target.checked)}
            className="rounded-slate"
          />
          <label className="text-xs text-slate-600">Show cut guides (layout only)</label>
        </div>
      </div>
    </div>
  );
}
