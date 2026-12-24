import { hexToRgba } from "./animationEngine";

export const CANVAS_MAX_DPR = 1.5;
export const CANVAS_COMPACT_DPR = 1.25;

export function canvasDpr(compact: boolean, scale = 1) {
  const base = Math.min(window.devicePixelRatio || 1, compact ? CANVAS_COMPACT_DPR : CANVAS_MAX_DPR);
  return Math.max(0.75, base * scale);
}

export function sizeCanvas(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  compact: boolean,
  scale = 1
) {
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, rect.width);
  const h = Math.max(1, rect.height);
  const dpr = canvasDpr(compact, scale);
  const pixelWidth = Math.max(1, Math.floor(w * dpr));
  const pixelHeight = Math.max(1, Math.floor(h * dpr));
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w, h, dpr };
}

export class FrameBudget {
  quality = 1;
  private frames = 0;
  private duration = 0;

  sample(dt: number) {
    if (!Number.isFinite(dt) || dt <= 0 || dt > 120) return this.quality;
    this.frames += 1;
    this.duration += dt;
    if (this.frames < 24 && this.duration < 400) return this.quality;

    const average = this.duration / this.frames;
    if (average > 20) {
      this.quality = Math.max(0.42, this.quality - 0.12);
    } else if (average < 15.5) {
      this.quality = Math.min(1, this.quality + 0.05);
    }
    this.frames = 0;
    this.duration = 0;
    return this.quality;
  }

  reset() {
    this.quality = 1;
    this.frames = 0;
    this.duration = 0;
  }
}

export function createGlowSprite(color: string, size = 32) {
  const sprite = document.createElement("canvas");
  sprite.width = size;
  sprite.height = size;
  const ctx = sprite.getContext("2d");
  if (ctx) {
    const half = size / 2;
    const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, hexToRgba(color, 0.5));
    gradient.addColorStop(0.22, hexToRgba(color, 0.2));
    gradient.addColorStop(0.58, hexToRgba(color, 0.055));
    gradient.addColorStop(1, hexToRgba(color, 0));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  return sprite;
}

export function createCoreSprite(color: string, size = 16) {
  const sprite = document.createElement("canvas");
  sprite.width = size;
  sprite.height = size;
  const ctx = sprite.getContext("2d");
  if (ctx) {
    const half = size / 2;
    const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, hexToRgba(color, 0.92));
    gradient.addColorStop(0.3, hexToRgba(color, 0.42));
    gradient.addColorStop(1, hexToRgba(color, 0));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  return sprite;
}

export function rgbaStyles(colors: readonly string[], alpha: number) {
  return colors.map((color) => hexToRgba(color, alpha));
}
