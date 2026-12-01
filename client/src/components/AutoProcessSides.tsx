import { useEffect, useRef } from "react";
import { useApp } from "../store";
import { loadImage, processImage } from "../lib/canvas";

/**
 * Ensures every imported side has a processed image, even if the user never
 * opened it in the Edit step. Runs one image at a time to keep the UI smooth.
 */
export function AutoProcessSides() {
  const { layout, actions } = useApp();
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const running = useRef(false);
  const started = useRef(new Set<string>());

  useEffect(() => {
    const run = async () => {
      if (running.current) return;
      running.current = true;
      try {
        for (;;) {
          const next = layoutRef.current.sides.find(
            (s) => s.fileUrl && !s.processedUrl && !started.current.has(s.id)
          );
          if (!next) break;
          started.current.add(next.id);
          try {
            const editKey = JSON.stringify(next.edit);
            const img = await loadImage(next.fileUrl!);
            const res = await processImage(img, {
              crop: next.edit.crop ?? undefined,
              rotate: next.edit.rotate,
              flipH: next.edit.flipH,
              flipV: next.edit.flipV,
              brightness: next.edit.brightness,
              contrast: next.edit.contrast,
              deskew: next.edit.deskew,
            });
            const current = layoutRef.current.sides.find((s) => s.id === next.id);
            if (!current) continue;
            if (current.processedUrl) continue;
            if (JSON.stringify(current.edit) !== editKey) {
              // The user edited this side while it was rendering; retry later.
              started.current.delete(next.id);
              continue;
            }
            actions.updateSide(next.id, {
              processedUrl: res.dataUrl,
              pW: res.width,
              pH: res.height,
            });
          } catch (err) {
            console.warn("Could not process side", next.label, err);
          }
        }
      } finally {
        running.current = false;
      }
    };
    void run();
  }, [layout.sides, actions]);

  return null;
}
