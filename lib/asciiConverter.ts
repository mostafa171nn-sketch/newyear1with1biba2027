import { PORTRAIT_CHARS } from "./colorPalette";

export interface AsciiPoint {
  x: number;
  y: number;
  char: string;
  brightness: number;
  alpha: number;
  step: number;
}


export function brightnessToChar(b: number) {
  const idx = Math.min(PORTRAIT_CHARS.length - 1, Math.floor((1 - b) * PORTRAIT_CHARS.length));
  return PORTRAIT_CHARS[idx];
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Portrait image failed to load"));
    img.src = src;
  });
}

export async function imageToAscii(
  src: string,
  boxWidth: number,
  boxHeight: number,
  columns = 108
): Promise<AsciiPoint[]> {
  const img = await loadImage(src);
  const aspect = img.naturalHeight / img.naturalWidth;
  const rows = Math.max(12, Math.round((columns * aspect) / 1.28));

  const canvas = document.createElement("canvas");
  canvas.width = columns;
  canvas.height = rows;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.drawImage(img, 0, 0, columns, rows);
  const data = ctx.getImageData(0, 0, columns, rows).data;

  const scale = Math.min(boxWidth / columns, boxHeight / (rows * 1.28));
  const offsetX = (boxWidth - columns * scale) / 2;
  const offsetY = (boxHeight - rows * scale * 1.28) / 2;

  const points: AsciiPoint[] = [];

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const i = (y * columns + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3] / 255;
      const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      if (lum < 0.045 * a) continue;
      const brightness = Math.max(0, Math.min(1, lum * a));
      points.push({
        x: offsetX + x * scale,
        y: offsetY + y * scale * 1.28,
        char: brightnessToChar(brightness),
        brightness,
        alpha: 0.35 + brightness * 0.65,
        step: scale,
      });

    }
  }
  return points;
}
