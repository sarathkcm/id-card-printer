import { useApp, PAGE_SIZE_DEFS, resolveDocSize } from "../store";
import { buildPrintPages } from "../lib/pdf-export";
import { SideImage } from "./SideImage";

/** Exact-size pages rendered only by the browser print pipeline. */
export function PrintSheets() {
  const { layout } = useApp();
  const pages = buildPrintPages(layout);
  const pageDef = PAGE_SIZE_DEFS[layout.pageSize];
  const isLandscape = layout.pageOrientation === "landscape";
  const effW = isLandscape ? pageDef.heightMM : pageDef.widthMM;
  const effH = isLandscape ? pageDef.widthMM : pageDef.heightMM;
  const def = resolveDocSize(layout);

  return (
    <div className="print-root" aria-hidden="true">
      {pages.map((page) => (
        <div
          key={page.index}
          className="print-sheet"
          style={{ width: `${effW}mm`, height: `${effH}mm` }}
        >
          {page.sides.map((side) => {
            if (!side.processedUrl) return null;
            const w = side.rotated ? def.h : def.w;
            const h = side.rotated ? def.w : def.h;
            return (
              <div
                key={side.id}
                style={{
                  position: "absolute",
                  left: `${side.xMM}mm`,
                  top: `${side.yMM}mm`,
                  width: `${w}mm`,
                  height: `${h}mm`,
                }}
              >
                <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}>
                  <SideImage side={side} origWMM={def.w} origHMM={def.h} />
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
