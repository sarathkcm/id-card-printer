/**
 * Client-side image processing for document editing.
 * Fully offline — runs on HTML5 Canvas.
 */

export interface ProcessResult {
  dataUrl: string;
  width: number;
  height: number;
}

function createCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to load image"));
    img.src = url;
  });
}

/** Process image: crop, rotate, flip, brightness/contrast, de-skew. */
export async function processImage(
  img: HTMLImageElement,
  ops: {
    crop?: { x: number; y: number; w: number; h: number };
    rotate?: number;
    flipH?: boolean;
    flipV?: boolean;
    brightness?: number;
    contrast?: number;
    deskew?: number;
  }
): Promise<ProcessResult> {
  const {
    crop,
    rotate = 0,
    flipH = false,
    flipV = false,
    brightness = 1,
    contrast = 1,
    deskew = 0,
  } = ops;

  // 1. Crop
  let sx = 0, sy = 0, sw = img.width, sh = img.height;
  if (crop) {
    sx = Math.max(0, Math.min(crop.x, img.width - 1));
    sy = Math.max(0, Math.min(crop.y, img.height - 1));
    sw = Math.max(1, Math.min(crop.w, img.width - sx));
    sh = Math.max(1, Math.min(crop.h, img.height - sy));
  }

  const tmp = createCanvas(sw, sh);
  const tctx = tmp.getContext("2d")!;
  tctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

  // 2. Rotation + flip combined transform
  const totalRad = ((rotate + deskew) * Math.PI) / 180;
  const cos = Math.abs(Math.cos(totalRad));
  const sin = Math.abs(Math.sin(totalRad));
  const outW = sw * cos + sh * sin;
  const outH = sh * cos + sw * sin;

  const canvas = createCanvas(outW, outH);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;

  ctx.filter = `brightness(${brightness}) contrast(${contrast * 100}%)`;

  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(totalRad);
  // Apply flips
  if (flipH) ctx.scale(-1, 1);
  if (flipV) ctx.scale(1, -1);
  // When both flipped, scale(-1,-1) effectively rotates 180; handle by drawing twice? 
  // Simpler: apply flipH then flipV as separate scale which composes correctly.
  ctx.drawImage(tmp, -sw / 2, -sh / 2, sw, sh);
  ctx.restore();

  return { dataUrl: canvas.toDataURL("image/png", 1.0), width: canvas.width, height: canvas.height };
}

/** Auto de-skew estimate using projection profile. Returns angle in degrees. */
export async function estimateDeskew(img: HTMLImageElement): Promise<number> {
  const maxDim = 400;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;

  const dark = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      dark[y * w + x] = gray < 140 ? 1 : 0;
    }
  }

  let bestAngle = 0;
  let bestScore = -1;
  for (let a = -25; a <= 25; a += 0.5) {
    const rad = (a * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const projLen = w + h;
    const proj = new Float32Array(projLen);
    const offset = h;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!dark[y * w + x]) continue;
        const xr = x * cos - y * sin;
        const idx = Math.round(xr) + offset;
        if (idx >= 0 && idx < projLen) proj[idx] += 1;
      }
    }
    let mean = 0;
    for (let i = 0; i < projLen; i++) mean += proj[i];
    mean /= projLen;
    let score = 0;
    for (let i = 0; i < projLen; i++) {
      const d = proj[i] - mean;
      score += d * d;
    }
    if (score > bestScore) {
      bestScore = score;
      bestAngle = a;
    }
  }
  return bestAngle;
}

export function dataUrlToFile(dataUrl: string, filename: string): File {
  const arr = dataUrl.split(",");
  const mime = arr[0].match(/:(.*?);/)?.[1] || "image/png";
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) u8arr[n] = bstr.charCodeAt(n);
  return new File([u8arr], filename, { type: mime });
}
