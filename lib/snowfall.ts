import { hexToRgba } from "./animationEngine";
import { mulberry32 } from "./colorPalette";
import { createCoreSprite, createGlowSprite } from "./canvasRuntime";

export type SnowBounds = { x: number; y: number; w: number; h: number };
export type SnowDrawOptions = { alpha?: number; clip?: (ctx: CanvasRenderingContext2D) => void; clipRule?: CanvasFillRule };

type Flake = {
  x: number;
  y: number;
  size: number;
  speed: number;
  drift: number;
  sway: number;
  phase: number;
  rotation: number;
  spin: number;
  depth: number;
  color: number;
};

const TAU = Math.PI * 4;
const SNOW_COLORS = ["#ffffff", "#d9fbff", "#8ef0ff", "#4de2ff"] as const;

export class SnowfallSystem {
  private flakes: Flake[] = [];
  private glowSprites = SNOW_COLORS.map((color) => createGlowSprite(color, 24));
  private coreSprites = SNOW_COLORS.map((color) => createCoreSprite(color, 12));
  private random = mulberry32(913);
  private baseHeight = 1;

  constructor(private count: number) { }

  resize(width: number, height: number) {
    this.baseHeight = Math.max(1, height);
    this.random = mulberry32(913);
    this.flakes = Array.from({ length: this.count }, () => this.makeFlake(true));
  }

  private makeFlake(initial: boolean): Flake {
    const depth = this.random();
    const colorRoll = this.random();
    return {
      x: this.random(),
      y: initial ? this.random() * 1.12 - 0.06 : -0.06 - this.random() * 0.12,
      size: Math.min(4.4, 1.2 + this.random() * 2.8 * (0.6 + depth * 0.7)),
      speed: (0.055 + this.random() * 0.16) * (0.55 + depth * 0.85),
      drift: (this.random() - 0.5) * 0.018,
      sway: 0.008 + this.random() * 0.018,
      phase: this.random() * TAU,
      rotation: this.random() * TAU,
      spin: (this.random() - 0.5) * 0.0007,
      depth,
      color: colorRoll < 0.48 ? 0 : colorRoll < 0.76 ? 1 : colorRoll < 0.93 ? 2 : 3,
    };
  }

  update(dt: number, now: number) {
    const elapsed = dt / 1000;
    for (let i = 0; i < this.flakes.length; i++) {
      const flake = this.flakes[i];
      flake.y += flake.speed * elapsed;
      flake.x += (flake.drift + Math.sin(now * 0.001 + flake.phase) * flake.sway) * elapsed;
      flake.rotation += flake.spin * dt;
      if (flake.y > 1.08 || flake.x < -0.08 || flake.x > 1.08) {
        this.flakes[i] = this.makeFlake(false);
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D, bounds: SnowBounds, options: SnowDrawOptions = {}) {
    if (bounds.w <= 0 || bounds.h <= 0) return;
    const alpha = options.alpha ?? 1;
    const scale = Math.max(0.42, Math.min(1.15, bounds.h / this.baseHeight));
    ctx.save();
    if (options.clip) {
      ctx.beginPath();
      options.clip(ctx);
      ctx.clip(options.clipRule ?? 'nonzero');
    }
    ctx.globalCompositeOperation = "lighter";
    for (const flake of this.flakes) {
      const x = bounds.x + flake.x * bounds.w;
      const y = bounds.y + flake.y * bounds.h;
      if (y < bounds.y - 8 || y > bounds.y + bounds.h + 8) continue;
      const size = flake.size * scale;
      const glowSize = size * (6 + flake.depth * 4);
      const opacity = alpha * (0.18 + flake.depth * 0.42);
      ctx.globalAlpha = opacity * 0.5;
      ctx.drawImage(this.glowSprites[flake.color], x - glowSize / 2, y - glowSize / 2, glowSize, glowSize);

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(flake.rotation);
      ctx.lineCap = "round";
      ctx.globalAlpha = opacity;
      ctx.drawImage(this.coreSprites[flake.color], -size / 2, -size / 2, size, size);

      ctx.globalAlpha = opacity * 0.75;
      ctx.strokeStyle = hexToRgba(SNOW_COLORS[flake.color], 0.55);
      ctx.lineWidth = Math.max(0.5, size * 0.22);
      ctx.beginPath();
      for (let arm = 0; arm < 3; arm++) {
        const angle = arm * (Math.PI / 3);
        const ax = Math.cos(angle) * size * 0.84;
        const ay = Math.sin(angle) * size * 0.84;
        ctx.moveTo(-ax, -ay);
        ctx.lineTo(ax, ay);
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.restore();
  }
}
