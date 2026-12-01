import { useEffect, useRef, useState } from "react";
import { useApp, PAGE_SIZE_DEFS, resolveDocSize } from "../store";
import type { DocSide } from "../types";
import { SideImage } from "./SideImage";
import { Trash2, RotateCw, ArrowLeft, ArrowRight, MapPin, LayoutGrid } from "lucide-react";

const PAGE_SCALE = 4; // preview pixels per millimetre

function round1(n: number) {
  return Math.round(n * 10) / 10;
}

function CutMarks({ w, h }: { w: number; h: number }) {
  const offset = 2 * PAGE_SCALE;
  const len = 3 * PAGE_SCALE;
  const thickness = 1;
  const line = (left: number, top: number, width: number, height: number, key: string) => (
    <div
      key={key}
      className="absolute bg-slate-900"
      style={{ left, top, width, height }}
    />
  );
  return (
    <div className="absolute pointer-events-none" style={{ inset: 0, overflow: "visible" }}>
      {line(-offset, -offset, len, thickness, "tl-h")}
      {line(-offset, -offset, thickness, len, "tl-v")}
      {line(w + offset - len, -offset, len, thickness, "tr-h")}
      {line(w + offset, -offset, thickness, len, "tr-v")}
      {line(-offset, h + offset, len, thickness, "bl-h")}
      {line(-offset, h + offset - len, thickness, len, "bl-v")}
      {line(w + offset - len, h + offset, len, thickness, "br-h")}
      {line(w + offset, h + offset - len, thickness, len, "br-v")}
    </div>
  );
}

function SideCard({
  side,
  def,
  active,
  showCutMarks,
  effW,
  effH,
}: {
  side: DocSide;
  def: { w: number; h: number };
  active: boolean;
  showCutMarks: boolean;
  effW: number;
  effH: number;
}) {
  const { actions } = useApp();
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ px: number; py: number; xMM: number; yMM: number } | null>(null);

  const wMM = side.rotated ? def.h : def.w;
  const hMM = side.rotated ? def.w : def.h;
  const w = wMM * PAGE_SCALE;
  const h = hMM * PAGE_SCALE;

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button")) return;
    e.stopPropagation();
    e.preventDefault();
    actions.setActiveSide(side.id);
    dragRef.current = { px: e.clientX, py: e.clientY, xMM: side.xMM, yMM: side.yMM };
    setDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const start = dragRef.current;
    if (!start) return;
    const dx = (e.clientX - start.px) / PAGE_SCALE;
    const dy = (e.clientY - start.py) / PAGE_SCALE;
    const x = Math.max(0, Math.min(effW - wMM, start.xMM + dx));
    const y = Math.max(0, Math.min(effH - hMM, start.yMM + dy));
    actions.updateSide(side.id, { xMM: round1(x), yMM: round1(y) });
  };

  const endDrag = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setDragging(false);
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
  };

  return (
    <div
      className={`absolute ${dragging ? "z-30" : "z-10"}`}
      style={{ left: `${side.xMM * PAGE_SCALE}px`, top: `${side.yMM * PAGE_SCALE}px` }}
    >
      {showCutMarks && <CutMarks w={w} h={h} />}
      <div
        className={`relative group cursor-grab active:cursor-grabbing touch-none select-none border-2 rounded-sm shadow-sm ${
          active
            ? "border-indigo-500 ring-2 ring-indigo-200"
            : side.processedUrl
              ? "border-slate-300"
              : "border-dashed border-slate-400"
        } ${dragging ? "shadow-xl" : ""}`}
        style={{
          width: `${w}px`,
          height: `${h}px`,
          backgroundColor: side.processedUrl ? "#fff" : "rgba(255,255,255,0.6)",
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        title={`${side.label} — drag to move`}
      >
        {side.processedUrl ? (
          <div className="absolute inset-0 overflow-hidden">
            <SideImage side={side} origWMM={def.w} origHMM={def.h} />
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 px-1">
            <span className="text-[10px] font-medium text-center leading-tight">{side.label}</span>
            <span className="text-[9px] mt-0.5">not processed</span>
          </div>
        )}

        <div className="absolute -top-5 left-0 text-[9px] font-mono bg-white/90 border border-slate-200 rounded px-1 text-slate-600">
          {side.xMM.toFixed(1)}, {side.yMM.toFixed(1)} mm
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            actions.removeSide(side.id);
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 bg-white border border-slate-300 rounded-full p-1 text-slate-500 hover:text-red-600 shadow-sm"
          title="Remove side"
        >
          <Trash2 className="w-3 h-3" />
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            actions.updateSide(side.id, { rotated: !side.rotated });
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute -bottom-2 -right-2 opacity-0 group-hover:opacity-100 bg-white border border-slate-300 rounded-full p-1 text-slate-500 hover:text-indigo-600 shadow-sm"
          title="Rotate card 90°"
        >
          <RotateCw className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}

export function LayoutComposer() {
  const { layout, activeSideId, actions } = useApp();
  const pageDef = PAGE_SIZE_DEFS[layout.pageSize];
  const def = resolveDocSize(layout);
  const isLandscape = layout.pageOrientation === "landscape";
  const effW = isLandscape ? pageDef.heightMM : pageDef.widthMM;
  const effH = isLandscape ? pageDef.widthMM : pageDef.heightMM;
  const pageW = effW * PAGE_SCALE;
  const pageH = effH * PAGE_SCALE;

  const pagesCount = Math.max(1, ...layout.sides.map((s) => (s.pageIndex ?? 0) + 1));
  const [viewPage, setViewPage] = useState(0);
  useEffect(() => {
    setViewPage((p) => Math.min(p, pagesCount - 1));
  }, [pagesCount]);

  const activeSide = layout.sides.find((s) => s.id === activeSideId) ?? null;
  const sidesOnPage = layout.sides.filter((s) => (s.pageIndex ?? 0) === viewPage);

  const handlePageClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) actions.setActiveSide(null);
  };

  return (
    <div className="no-print flex flex-col h-full bg-white border border-slate-200 rounded-xl overflow-hidden min-h-0">
      {/* Page tabs */}
      <div className="h-9 px-3 bg-slate-50 border-b border-slate-200 flex items-center gap-2 shrink-0">
        <LayoutGrid className="w-3.5 h-3.5 text-slate-500" />
        <span className="text-[11px] font-medium text-slate-600">
          Page {viewPage + 1} of {pagesCount}
        </span>
        <div className="flex items-center gap-1 ml-1">
          <button
            onClick={() => setViewPage((p) => Math.max(0, p - 1))}
            disabled={viewPage === 0}
            className="p-0.5 rounded border border-slate-300 text-slate-500 disabled:opacity-30 hover:bg-white"
            title="Previous page"
          >
            <ArrowLeft className="w-3 h-3" />
          </button>
          <button
            onClick={() => setViewPage((p) => Math.min(pagesCount - 1, p + 1))}
            disabled={viewPage >= pagesCount - 1}
            className="p-0.5 rounded border border-slate-300 text-slate-500 disabled:opacity-30 hover:bg-white"
            title="Next page"
          >
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
        <div className="flex-1" />
        <span className="text-[10px] font-mono text-slate-500">
          {effW} × {effH} mm
        </span>
      </div>

      {/* Page canvas */}
      <div
        className="flex-1 flex items-start justify-center bg-slate-100 overflow-auto min-h-0 p-6"
        onClick={handlePageClick}
      >
        <div
          className="relative bg-white shadow-xl border border-slate-300 shrink-0"
          style={{ width: `${pageW}px`, height: `${pageH}px` }}
        >
          {/* Margin guide */}
          <div
            className="absolute border border-dashed border-indigo-300 bg-indigo-500/5 pointer-events-none"
            style={{
              top: `${layout.marginMM * PAGE_SCALE}px`,
              left: `${layout.marginMM * PAGE_SCALE}px`,
              width: `${Math.max(0, effW - layout.marginMM * 2) * PAGE_SCALE}px`,
              height: `${Math.max(0, effH - layout.marginMM * 2) * PAGE_SCALE}px`,
            }}
          />

          {sidesOnPage.map((side) => (
            <SideCard
              key={side.id}
              side={side}
              def={def}
              active={side.id === activeSideId}
              showCutMarks={layout.showCutMarks}
              effW={effW}
              effH={effH}
            />
          ))}

          {sidesOnPage.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-400">
              Nothing on this page yet.
            </div>
          )}
        </div>
      </div>

      {/* Side list + selected side controls */}
      <div className="bg-white border-t border-slate-200 shrink-0 max-h-[45%] overflow-y-auto p-3 flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
            Sides on this page
          </h3>
          <span className="text-[10px] text-slate-400">
            Drag a card on the sheet to move it
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {sidesOnPage.map((side) => (
            <div
              key={side.id}
              className={`flex items-center gap-2 px-2 py-1.5 rounded text-sm transition border cursor-pointer ${
                side.id === activeSideId
                  ? "bg-indigo-50 border-indigo-200"
                  : "bg-slate-50 border-transparent hover:border-slate-300"
              }`}
              onClick={() => actions.setActiveSide(side.id)}
            >
              <div className="w-8 h-6 rounded overflow-hidden bg-slate-200 text-slate-600 text-[9px] font-mono shrink-0 flex items-center justify-center">
                {side.processedUrl ? (
                  <img src={side.processedUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  side.label[0]
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="truncate">{side.label}</div>
                <div className="text-[10px] text-slate-400 font-mono">
                  {side.xMM.toFixed(1)}, {side.yMM.toFixed(1)} mm
                  {side.rotated ? " • rotated" : ""}
                </div>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  actions.removeSide(side.id);
                }}
                className="text-slate-400 hover:text-red-500 p-1"
                title="Remove side"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>

        {activeSide && (
          <div className="border border-slate-200 rounded-lg p-2.5 bg-slate-50 space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                {activeSide.label} — position
              </div>
              <span className="text-[10px] text-slate-400 font-mono">
                page {(activeSide.pageIndex ?? 0) + 1}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-500 block mb-1">X (mm)</label>
                <input
                  type="number"
                  step="0.1"
                  value={activeSide.xMM}
                  onChange={(e) =>
                    actions.updateSide(activeSide.id, {
                      xMM: Math.max(0, round1(Number(e.target.value) || 0)),
                    })
                  }
                  className="w-full h-7 text-[11px] border border-slate-300 rounded px-1.5 bg-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-500 block mb-1">Y (mm)</label>
                <input
                  type="number"
                  step="0.1"
                  value={activeSide.yMM}
                  onChange={(e) =>
                    actions.updateSide(activeSide.id, {
                      yMM: Math.max(0, round1(Number(e.target.value) || 0)),
                    })
                  }
                  className="w-full h-7 text-[11px] border border-slate-300 rounded px-1.5 bg-white"
                />
              </div>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Card size</span>
              <span className="font-mono">
                {activeSide.rotated ? def.h : def.w} × {activeSide.rotated ? def.w : def.h} mm
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() =>
                  actions.updateSide(activeSide.id, { rotated: !activeSide.rotated })
                }
                className="flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] border border-slate-300 rounded hover:bg-white"
              >
                <RotateCw className="w-3 h-3" /> Rotate card
              </button>
              <button
                onClick={() =>
                  actions.moveSideToPage(
                    activeSide.id,
                    viewPage === pagesCount - 1 ? 0 : viewPage + 1
                  )
                }
                className="flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] border border-slate-300 rounded hover:bg-white"
              >
                <MapPin className="w-3 h-3" /> Move page
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
