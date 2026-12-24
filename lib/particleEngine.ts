import { clamp, easeOutCubic, hexToRgba } from "./animationEngine";
import { mulberry32 } from "./colorPalette";

export type ParticleKind = "dot" | "char" | "streak";

export interface Particle {
  x: number;
  y: number;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  char: string;
  delay: number;
  alpha: number;
  glow: number;
  kind: ParticleKind;
  seed: number;
}

export interface EngineOptions {
  assembleDuration?: number;
  drift?: number;
  globalAlpha?: number;
  additive?: boolean;
}

export class ParticleEngine {
  particles: Particle[] = [];

  constructor(count: number, seed = 1) {
    this.particles = [];
    void count;
    void seed;
  }

  setParticles(list: Particle[]) {
    this.particles = list;
  }

  static makeList(
    count: number,
    seed: number,
    factory: (i: number, r: () => number) => Particle
  ): Particle[] {
    const r = mulberry32(seed);
    const list: Particle[] = [];
    for (let i = 0; i < count; i++) list.push(factory(i, r));
    return list;
  }

  assemble(progress: number, time: number, opts: EngineOptions = {}) {
    const drift = opts.drift ?? 0;
    const dur = opts.assembleDuration ?? 0.62;
    for (const p of this.particles) {
      const local = clamp((progress - p.delay) / dur);
      const e = easeOutCubic(local);
      const wobble = drift
        ? Math.sin(time * 0.0012 + p.seed * 12.9898) * drift * (0.25 + p.seed)
        : 0;
      p.x = p.sx + (p.tx - p.sx) * e + wobble;
      p.y = p.sy + (p.ty - p.sy) * e + wobble * 0.6;
      p.alpha = local <= 0 ? 0 : clamp(local * 1.4) * p.alpha;
    }
  }

  burst(dt: number, gravity = 0.00006) {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += gravity * dt;
      p.alpha = Math.max(0, p.alpha - dt * 0.00018);
    }
  }

  draw(ctx: CanvasRenderingContext2D, opts: EngineOptions = {}) {
    const prev = ctx.globalCompositeOperation;
    if (opts.additive !== false) ctx.globalCompositeOperation = "lighter";
    for (const p of this.particles) {
      if (p.alpha <= 0.002) continue;
      ctx.globalAlpha = p.alpha * (opts.globalAlpha ?? 1);
      ctx.fillStyle = p.color;
      if (p.glow > 0) {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = p.glow;
      } else {
        ctx.shadowBlur = 0;
      }
      if (p.kind === "char") {
        ctx.font = `${p.size}px "Courier New", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(p.char, p.x, p.y);
      } else if (p.kind === "streak") {
        ctx.fillRect(p.x, p.y, p.size * 2.2, Math.max(0.6, p.size * 0.35));
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = prev;
  }

  drawColored(
    ctx: CanvasRenderingContext2D,
    colorFor: (p: Particle) => string,
    opts: EngineOptions = {}
  ) {
    const original = this.particles.map((p) => p.color);
    for (let i = 0; i < this.particles.length; i++) this.particles[i].color = colorFor(this.particles[i]);
    this.draw(ctx, opts);
    for (let i = 0; i < this.particles.length; i++) this.particles[i].color = original[i];
  }
}

export function makeParticle(partial: Partial<Particle>): Particle {
  return {
    x: 0,
    y: 0,
    sx: 0,
    sy: 0,
    tx: 0,
    ty: 0,
    vx: 0,
    vy: 0,
    size: 1,
    color: "#fff",
    char: ".",
    delay: 0,
    alpha: 1,
    glow: 0,
    kind: "dot",
    seed: Math.random(),
    ...partial,
  };
}

export function fadeColor(p: Particle, color: string) {
  return hexToRgba(color, p.alpha);
}
