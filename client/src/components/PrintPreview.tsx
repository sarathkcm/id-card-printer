import { useCallback } from "react";
import { useApp, PAGE_SIZE_DEFS, resolveDocSize } from "../store";
import { buildPrintPages } from "../lib/pdf-export";
import { SideImage } from "./SideImage";
import { Printer, FileText } from "lucide-react";

interface Props {
  onPrint: () => void;
  onExport: () => void;
}

export function PrintPreview({ onPrint, onExport }: Props) {
  const { layout } = useApp();
  const pages = buildPrintPages(layout);
  const pageDef = PAGE_SIZE_DEFS[layout.pageSize];
  const isLandscape = layout.pageOrientation === "landscape";
  const effW = isLandscape ? pageDef.heightMM : pageDef.widthMM;
  const effH = isLandscape ? pageDef.widthMM : pageDef.heightMM;
  const def = resolveDocSize(layout);

  const processedCount = layout.sides.filter((s) => s.processedUrl).length;

  const handlePrint = useCallback(() => {
    onPrint();
  }, [onPrint]);

  return (
    <div className="flex flex-col h-full bg-white border border-slate-200 rounded-xl overflow-hidden min-h-0">
      <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-col gap-3 shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wider">Print preview</h2>
            <p className="text-xs text-slate-500">
              Pages sized exactly at {pageDef.label} — print at 100% scale, no fit-to-page.
            </p>
          </div>
          <span className="text-[10px] font-mono text-slate-500 bg-white px-2 py-1 rounded border border-slate-200">
            {pages.length} page(s)
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={handlePrint}
            disabled={processedCount === 0}
            className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold shadow-sm hover:bg-indigo-700 transition disabled:bg-slate-300 disabled:cursor-not-allowed"
          >
            <Printer className="w-4 h-4" /> Print now
          </button>
          <button
            onClick={onExport}
            disabled={processedCount === 0}
            className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FileText className="w-4 h-4" /> Export PDF
          </button>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3 text-xs text-slate-600 space-y-1 shrink-0">
          <div className="flex justify-between"><span>Print scale:</span> <span className="font-mono">100% (do not scale)</span></div>
          <div className="flex justify-between"><span>Page size:</span> <span className="font-mono">{pageDef.label} ({pageDef.widthMM} × {pageDef.heightMM} mm)</span></div>
          <div className="flex justify-between"><span>Orientation:</span> <span className="font-mono">{layout.pageOrientation}</span></div>
          <div className="flex justify-between"><span>Effective:</span> <span className="font-mono">{effW} × {effH} mm</span></div>
          <div className="flex justify-between"><span>Card size:</span> <span className="font-mono">{def.w} × {def.h} mm</span></div>
          <div className="flex justify-between"><span>Margin:</span> <span className="font-mono">{layout.marginMM} mm</span></div>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-4 bg-slate-100 min-h-0">
        <div className="mx-auto w-max">
          {pages.map((page) => (
            <div
              key={page.index}
              className="mb-6 bg-white border border-slate-300 shadow-sm relative"
              style={{ width: `${effW}mm`, height: `${effH}mm` }}
            >
              <div className="absolute -top-5 left-0 text-[10px] text-slate-400 font-mono">
                Page {page.index + 1}
              </div>
              {page.sides.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-300">
                  Empty page
                </div>
              )}
              {page.sides.map((side) => {
                const w = side.rotated ? def.h : def.w;
                const h = side.rotated ? def.w : def.h;
                return (
                  <div
                    key={side.id}
                    className="absolute"
                    style={{
                      left: `${side.xMM}mm`,
                      top: `${side.yMM}mm`,
                      width: `${w}mm`,
                      height: `${h}mm`,
                    }}
                    title={side.label}
                  >
                    <div
                      className={`relative w-full h-full overflow-hidden ${
                        side.processedUrl ? "border border-slate-300 bg-white" : "border-2 border-dashed border-slate-300"
                      }`}
                    >
                      {side.processedUrl ? (
                        <SideImage side={side} origWMM={def.w} origHMM={def.h} />
                      ) : (
                        <div className="h-full flex items-center justify-center text-slate-400 text-[10px] px-1 text-center">
                          {side.label} (not processed)
                        </div>
                      )}
                      <div className="absolute top-0 left-0 bg-black/60 text-white text-[8px] px-1 rounded-br">
                        {side.xMM.toFixed(1)},{side.yMM.toFixed(1)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
