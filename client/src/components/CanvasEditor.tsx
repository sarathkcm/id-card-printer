import { useRef, useState, useCallback, useEffect } from "react";
import { loadImage, processImage, estimateDeskew } from "../lib/canvas";
import type { SideEdit } from "../types";
import {
  RotateCw,
  RotateCcw,
  FlipHorizontal,
  FlipVertical,
  Wand,
  Crop as CropIcon,
  Maximize,
  Loader2,
} from "lucide-react";

interface Props {
  src: string;
  onProcessed: (dataUrl: string, w: number, h: number) => void;
  initialEdit: SideEdit;
  onEditChange: (edit: SideEdit) => void;
}

type CropHandle = "nw" | "ne" | "sw" | "se" | "move";

function sameCrop(a: SideEdit["crop"], b: SideEdit["crop"]): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
}

function sameEdit(a: SideEdit, b: SideEdit): boolean {
  return (
    sameCrop(a.crop, b.crop) &&
    a.rotate === b.rotate &&
    a.flipH === b.flipH &&
    a.flipV === b.flipV &&
    a.brightness === b.brightness &&
    a.contrast === b.contrast &&
    a.deskew === b.deskew
  );
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function CanvasEditor({ src, onProcessed, initialEdit, onEditChange }: Props) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [edit, setEdit] = useState<SideEdit>(initialEdit);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [cropMode, setCropMode] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [drag, setDrag] = useState<{
    type: CropHandle;
    start: { x: number; y: number };
    crop: NonNullable<SideEdit["crop"]>;
  } | null>(null);
  const [panning, setPanning] = useState(false);

  // Keep latest callbacks in refs so effects never re-run because the store
  // produced a new `actions` object.
  const onProcessedRef = useRef(onProcessed);
  onProcessedRef.current = onProcessed;
  const onEditChangeRef = useRef(onEditChange);
  onEditChangeRef.current = onEditChange;
  const sentEditRef = useRef<SideEdit>(initialEdit);

  const fitToView = useCallback((image: HTMLImageElement) => {
    const wr = wrapperRef.current;
    const availW = Math.max(200, (wr?.clientWidth ?? 700) - 48);
    const availH = Math.max(200, (wr?.clientHeight ?? 520) - 48);
    const fit = Math.min(availW / image.width, availH / image.height, 1);
    setScale(fit > 0 ? fit : 1);
    setOffset({ x: 0, y: 0 });
  }, []);

  // Load the source image once per file.
  useEffect(() => {
    let cancelled = false;
    setLoadError(false);
    setPreview(null);
    loadImage(src)
      .then((image) => {
        if (cancelled) return;
        imgRef.current = image;
        setImg(image);
        fitToView(image);
        setEdit((prev) => {
          const valid =
            prev.crop &&
            prev.crop.x >= 0 &&
            prev.crop.y >= 0 &&
            prev.crop.x + prev.crop.w <= image.width + 1 &&
            prev.crop.y + prev.crop.h <= image.height + 1;
          return valid
            ? prev
            : { ...prev, crop: { x: 0, y: 0, w: image.width, h: image.height, unit: "px" } };
        });
      })
      .catch(() => {
        if (!cancelled) {
          setImg(null);
          setLoadError(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [src, fitToView]);

  // Accept edits made elsewhere (e.g. the sidebar sliders) without looping.
  useEffect(() => {
    setEdit((prev) => (sameEdit(prev, initialEdit) ? prev : initialEdit));
  }, [initialEdit]);

  // Render the processed result whenever the edit changes (debounced).
  useEffect(() => {
    if (!img) return;
    let cancelled = false;
    setProcessing(true);
    const timer = window.setTimeout(() => {
      processImage(img, {
        crop: edit.crop ?? undefined,
        rotate: edit.rotate,
        flipH: edit.flipH,
        flipV: edit.flipV,
        brightness: edit.brightness,
        contrast: edit.contrast,
        deskew: edit.deskew,
      })
        .then((res) => {
          if (cancelled) return;
          setPreview(res.dataUrl);
          onProcessedRef.current(res.dataUrl, res.width, res.height);
        })
        .catch(() => undefined)
        .finally(() => {
          if (!cancelled) setProcessing(false);
        });
    }, 90);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [img, edit]);

  // Tell the parent about local edits, but only when they really changed.
  useEffect(() => {
    if (sameEdit(sentEditRef.current, edit)) return;
    sentEditRef.current = edit;
    onEditChangeRef.current(edit);
  }, [edit]);

  const clientToImage = useCallback(
    (clientX: number, clientY: number) => {
      const wr = wrapperRef.current;
      if (!img || !wr) return { x: 0, y: 0 };
      const rect = wr.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2 + offset.x;
      const centerY = rect.top + rect.height / 2 + offset.y;
      return {
        x: (clientX - centerX) / scale + img.width / 2,
        y: (clientY - centerY) / scale + img.height / 2,
      };
    },
    [img, offset.x, offset.y, scale]
  );

  const startDrag = useCallback(
    (type: CropHandle, e: React.PointerEvent) => {
      if (!img || !edit.crop) return;
      e.preventDefault();
      e.stopPropagation();
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      const { x, y } = clientToImage(e.clientX, e.clientY);
      setDrag({ type, start: { x, y }, crop: { ...edit.crop } });
    },
    [img, edit.crop, clientToImage]
  );

  const onDragMove = useCallback(
    (e: React.PointerEvent) => {
      if (!drag || !img) return;
      const { x: sx, y: sy } = clientToImage(e.clientX, e.clientY);
      const dx = sx - drag.start.x;
      const dy = sy - drag.start.y;
      const c = drag.crop;
      const nc = { ...c };

      if (drag.type === "move") {
        nc.x = clamp(c.x + dx, 0, img.width - c.w);
        nc.y = clamp(c.y + dy, 0, img.height - c.h);
      } else if (drag.type === "nw") {
        nc.x = clamp(c.x + dx, 0, c.x + c.w - 10);
        nc.y = clamp(c.y + dy, 0, c.y + c.h - 10);
        nc.w = c.w - (nc.x - c.x);
        nc.h = c.h - (nc.y - c.y);
      } else if (drag.type === "ne") {
        nc.y = clamp(c.y + dy, 0, c.y + c.h - 10);
        nc.w = clamp(c.w + dx, 10, img.width - c.x);
        nc.h = c.h - (nc.y - c.y);
      } else if (drag.type === "sw") {
        nc.x = clamp(c.x + dx, 0, c.x + c.w - 10);
        nc.w = c.w - (nc.x - c.x);
        nc.h = clamp(c.h + dy, 10, img.height - c.y);
      } else {
        nc.w = clamp(c.w + dx, 10, img.width - c.x);
        nc.h = clamp(c.h + dy, 10, img.height - c.y);
      }
      setEdit((prev) => ({ ...prev, crop: nc }));
    },
    [drag, img, clientToImage]
  );

  // Pan the image with a drag when not editing the crop box.
  const lastPan = useRef({ x: 0, y: 0 });
  const onPanDown = (e: React.PointerEvent) => {
    if (cropMode) return;
    const target = e.target as HTMLElement;
    if (target.closest("[data-crop-box]")) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    lastPan.current = { x: e.clientX, y: e.clientY };
    setPanning(true);
  };
  const onPanMove = (e: React.PointerEvent) => {
    if (!panning) return;
    setOffset((o) => ({ x: o.x + (e.clientX - lastPan.current.x), y: o.y + (e.clientY - lastPan.current.y) }));
    lastPan.current = { x: e.clientX, y: e.clientY };
  };
  const onPanUp = () => setPanning(false);

  const displayW = img ? img.width * scale : 0;
  const displayH = img ? img.height * scale : 0;
  const cropBox = edit.crop
    ? {
        x: edit.crop.x * scale,
        y: edit.crop.y * scale,
        w: edit.crop.w * scale,
        h: edit.crop.h * scale,
      }
    : null;

  const resetEdit = () => {
    if (!img) return;
    setEdit({
      crop: { x: 0, y: 0, w: img.width, h: img.height, unit: "px" },
      rotate: 0,
      flipH: false,
      flipV: false,
      brightness: 1,
      contrast: 1,
      deskew: 0,
    });
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Toolbar */}
      <div className="px-4 py-2 bg-white border-b border-slate-200 flex items-center gap-2 flex-wrap shrink-0">
        <span className="text-xs text-slate-500 font-mono">
          {img ? `${img.width} × ${img.height} px` : "—"}
        </span>
        <div className="flex-1" />
        <div className="flex items-center gap-1 text-xs text-slate-500">
          <span>Zoom</span>
          <button
            onClick={() => setScale((s) => Math.max(0.1, s - 0.15))}
            className="w-6 h-6 rounded border border-slate-300 hover:bg-slate-100"
            title="Zoom out"
          >
            −
          </button>
          <span className="px-1 w-11 text-center">{Math.round(scale * 100)}%</span>
          <button
            onClick={() => setScale((s) => Math.min(4, s + 0.15))}
            className="w-6 h-6 rounded border border-slate-300 hover:bg-slate-100"
            title="Zoom in"
          >
            +
          </button>
        </div>
        <button
          onClick={() => setCropMode((v) => !v)}
          className={`flex items-center gap-1.5 px-2 py-1.5 text-xs border rounded transition ${
            cropMode
              ? "bg-indigo-50 border-indigo-300 text-indigo-700"
              : "border-slate-300 text-slate-600 hover:bg-slate-50"
          }`}
          title="Select the document crop area"
        >
          <CropIcon className="w-3 h-3" /> {cropMode ? "Cropping" : "Crop"}
        </button>
        <button
          onClick={async () => {
            if (!imgRef.current) return;
            const angle = await estimateDeskew(imgRef.current);
            setEdit((e) => ({ ...e, deskew: Math.round(angle * 2) / 2 }));
          }}
          className="flex items-center gap-1.5 px-2 py-1.5 text-xs border border-slate-300 rounded hover:bg-slate-50"
          title="Estimate tilt automatically"
        >
          <Wand className="w-3 h-3" /> De-skew
        </button>
        <button
          onClick={() => img && fitToView(img)}
          className="flex items-center gap-1.5 px-2 py-1.5 text-xs border border-slate-300 rounded hover:bg-slate-50"
          title="Fit to view and center"
        >
          <Maximize className="w-3 h-3" /> Fit
        </button>
      </div>

      {/* Canvas viewport */}
      <div
        ref={wrapperRef}
        className={`flex-1 relative overflow-hidden bg-slate-200 min-h-0 ${
          panning ? "cursor-grabbing" : cropMode ? "cursor-default" : "cursor-grab"
        }`}
        onPointerDown={onPanDown}
        onPointerMove={onPanMove}
        onPointerUp={onPanUp}
        onPointerCancel={onPanUp}
      >
        <div className="absolute inset-0 flex items-center justify-center p-6">
          {loadError ? (
            <div className="text-sm text-slate-500">Could not load this image.</div>
          ) : !img ? (
            <Loader2 className="w-6 h-6 text-slate-400 animate-spin" />
          ) : (
            <div
              className="relative shadow-lg bg-white"
              style={{
                width: `${displayW}px`,
                height: `${displayH}px`,
                transform: `translate(${offset.x}px, ${offset.y}px)`,
              }}
            >
              <img
                src={src}
                alt="Source document"
                draggable={false}
                className="block select-none"
                style={{ width: "100%", height: "100%", objectFit: "fill" }}
              />
              {!cropMode && preview && (
                <img
                  src={preview}
                  alt="Processed preview"
                  draggable={false}
                  className="absolute inset-0 w-full h-full select-none"
                  style={{ opacity: processing ? 0.75 : 1 }}
                />
              )}
              {cropMode && cropBox && (
                <div
                  data-crop-box
                  className="absolute border-2 border-indigo-500 bg-indigo-500/10 cursor-move select-none touch-none"
                  style={{
                    left: `${cropBox.x}px`,
                    top: `${cropBox.y}px`,
                    width: `${cropBox.w}px`,
                    height: `${cropBox.h}px`,
                  }}
                  onPointerDown={(e) => startDrag("move", e)}
                  onPointerMove={onDragMove}
                  onPointerUp={() => setDrag(null)}
                  onPointerCancel={() => setDrag(null)}
                >
                  {(["nw", "ne", "sw", "se"] as CropHandle[]).map((handle) => {
                    const cx = handle.includes("w") ? 0 : cropBox.w;
                    const cy = handle.includes("n") ? 0 : cropBox.h;
                    const cursor = `${handle.includes("n") ? "n" : "s"}-${handle.includes("w") ? "w" : "e"}-resize`;
                    return (
                      <div
                        key={handle}
                        className="absolute w-3 h-3 bg-white border border-indigo-500 rounded z-10 touch-none"
                        style={{ left: `${cx - 6}px`, top: `${cy - 6}px`, cursor }}
                        onPointerDown={(e) => startDrag(handle, e)}
                        onPointerMove={onDragMove}
                        onPointerUp={() => setDrag(null)}
                        onPointerCancel={() => setDrag(null)}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
        {processing && (
          <div className="absolute bottom-3 right-3 flex items-center gap-1.5 text-[11px] text-slate-600 bg-white/90 border border-slate-200 rounded-full px-2.5 py-1 shadow-sm">
            <Loader2 className="w-3 h-3 animate-spin" /> Processing
          </div>
        )}
      </div>

      {/* Adjustments */}
      <div className="px-3 sm:px-4 py-3 bg-white border-t border-slate-200 grid grid-cols-3 gap-2 sm:gap-3 shrink-0">
        <div>
          <div className="flex justify-between text-xs text-slate-500 mb-1">
            <span>Brightness</span>
            <span className="font-mono">{edit.brightness.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="0.5"
            max="1.5"
            step="0.05"
            value={edit.brightness}
            onChange={(e) => setEdit((prev) => ({ ...prev, brightness: Number(e.target.value) }))}
            className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
          />
        </div>
        <div>
          <div className="flex justify-between text-xs text-slate-500 mb-1">
            <span>Contrast</span>
            <span className="font-mono">{edit.contrast.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="0.5"
            max="1.5"
            step="0.05"
            value={edit.contrast}
            onChange={(e) => setEdit((prev) => ({ ...prev, contrast: Number(e.target.value) }))}
            className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
          />
        </div>
        <div>
          <div className="flex justify-between text-xs text-slate-500 mb-1">
            <span>De-skew (°)</span>
            <span className="font-mono">{edit.deskew.toFixed(1)}</span>
          </div>
          <input
            type="range"
            min="-25"
            max="25"
            step="0.5"
            value={edit.deskew}
            onChange={(e) => setEdit((prev) => ({ ...prev, deskew: Number(e.target.value) }))}
            className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
          />
        </div>
        <div className="col-span-3 flex items-end gap-2">
          <button
            onClick={resetEdit}
            className="flex-1 py-1.5 text-xs border border-slate-300 rounded text-slate-600 hover:bg-slate-50"
          >
            Reset all
          </button>
          <button
            onClick={() =>
              setEdit((prev) => ({
                ...prev,
                crop: img ? { x: 0, y: 0, w: img.width, h: img.height, unit: "px" } : null,
              }))
            }
            className="flex-1 py-1.5 text-xs border border-slate-300 rounded text-slate-600 hover:bg-slate-50"
          >
            Full image
          </button>
        </div>
      </div>

      {/* Transforms */}
      <div className="px-4 py-2 border-t border-slate-200 flex gap-2 shrink-0">
        <button
          onClick={() => setEdit((e) => ({ ...e, rotate: (e.rotate + 90) % 360 }))}
          className="flex-1 flex items-center justify-center gap-1.5 px-2 py-2 text-xs border border-slate-300 rounded hover:bg-slate-50"
          title="Rotate 90° clockwise"
        >
          <RotateCw className="w-3 h-3" /> CW 90°
        </button>
        <button
          onClick={() => setEdit((e) => ({ ...e, rotate: (((e.rotate - 90) % 360) + 360) % 360 }))}
          className="flex-1 flex items-center justify-center gap-1.5 px-2 py-2 text-xs border border-slate-300 rounded hover:bg-slate-50"
          title="Rotate 90° counter-clockwise"
        >
          <RotateCcw className="w-3 h-3" /> CCW 90°
        </button>
        <button
          onClick={() => setEdit((e) => ({ ...e, flipH: !e.flipH }))}
          className={`flex-1 flex items-center justify-center gap-1.5 px-2 py-2 text-xs border rounded ${
            edit.flipH ? "border-indigo-300 bg-indigo-50 text-indigo-700" : "border-slate-300 hover:bg-slate-50"
          }`}
          title="Flip horizontally"
        >
          <FlipHorizontal className="w-3 h-3" /> Flip H
        </button>
        <button
          onClick={() => setEdit((e) => ({ ...e, flipV: !e.flipV }))}
          className={`flex-1 flex items-center justify-center gap-1.5 px-2 py-2 text-xs border rounded ${
            edit.flipV ? "border-indigo-300 bg-indigo-50 text-indigo-700" : "border-slate-300 hover:bg-slate-50"
          }`}
          title="Flip vertically"
        >
          <FlipVertical className="w-3 h-3" /> Flip V
        </button>
      </div>
    </div>
  );
}
