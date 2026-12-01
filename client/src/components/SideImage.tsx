import type { DocSide } from "../types";

/**
 * Renders a processed side inside its exact-footprint box. When the side is
 * placed rotated, the image is rotated 90° clockwise inside the swapped box.
 */
export function SideImage({
  side,
  origWMM,
  origHMM,
}: {
  side: DocSide;
  origWMM: number;
  origHMM: number;
}) {
  if (!side.processedUrl) return null;
  if (!side.rotated) {
    return (
      <img
        src={side.processedUrl}
        alt={side.label}
        draggable={false}
        style={{ width: "100%", height: "100%", objectFit: "fill", display: "block" }}
      />
    );
  }
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}>
      <img
        src={side.processedUrl}
        alt={side.label}
        draggable={false}
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: `${origWMM}mm`,
          height: `${origHMM}mm`,
          objectFit: "fill",
          transform: "translate(-50%, -50%) rotate(90deg)",
        }}
      />
    </div>
  );
}
