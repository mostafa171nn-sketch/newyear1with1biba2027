"use client";

import { useEffect, useRef } from "react";
import { clamp, smoothstep } from "@/lib/animationEngine";
import { generateFlower, type FlowerType, type Glyph } from "@/lib/flowerGenerator";
import type { GardenFlower } from "@/lib/gardenGenerator";

function drawGlyph(ctx: CanvasRenderingContext2D, g: Glyph, x: number, y: number, alpha: number, fontSize: number) {
  if (alpha <= 0.01) return;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g.color;
  if (g.glow > 4) {
    ctx.shadowColor = g.color;
    ctx.shadowBlur = g.glow * 0.55;
  } else {
    ctx.shadowBlur = 0;
  }
  ctx.font = `${fontSize}px "Courier New", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(g.char, x, y);
}

export function drawFlower(
  ctx: CanvasRenderingContext2D,
  flower: GardenFlower,
  growth: number,
  time: number
) {
  const sway = Math.sin(time * 0.0009 * flower.sway + flower.phase) * (2.5 + flower.depth * 3.5);
  const g = clamp(growth);

  const baseFont = Math.max(7, flower.scale * 0.56);
  for (let i = 0; i < flower.stem.length; i++) {
    const s = flower.stem[i];
    const t = i / flower.stem.length;
    const local = smoothstep(s.delay, s.delay + 0.22, g);
    if (t > local) continue;
    drawGlyph(ctx, s, flower.x + s.dx + sway * 0.35, flower.y + s.dy, 0.85 * local, baseFont * s.size);
  }
  for (const l of flower.leaves) {
    const local = smoothstep(l.delay, l.delay + 0.3, g);
    drawGlyph(ctx, l, flower.x + l.dx + sway * 0.5, flower.y + l.dy, 0.9 * local, baseFont * l.size);
  }
  for (const gl of flower.glyphs) {
    const local = smoothstep(gl.delay, gl.delay + 0.32, g);
    const scaleIn = 0.35 + local * 0.65;
    drawGlyph(
      ctx,
      gl,
      flower.x + gl.dx * flower.scale * scaleIn + sway,
      flower.y + gl.dy * flower.scale * scaleIn,
      local,
      baseFont * gl.size
    );
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
}

type Props = { type: FlowerType; seed?: number; className?: string };

export default function AsciiFlower({ type, seed = 1, className = "" }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, rect.width * dpr);
    canvas.height = Math.max(1, rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const glyphs = generateFlower(type, seed);
    const flower: GardenFlower = {
      x: rect.width / 2,
      y: rect.height / 2,
      scale: Math.min(rect.width, rect.height) * 0.32,
      depth: 1,
      type,
      delay: 0,
      sway: 1,
      phase: 0,
      glyphs,
      stem: [],
      leaves: [],
    };
    drawFlower(ctx, flower, 1, 0);
  }, [type, seed]);
  return <canvas ref={canvasRef} className={className} aria-label={`${type} ascii flower`} />;
}
