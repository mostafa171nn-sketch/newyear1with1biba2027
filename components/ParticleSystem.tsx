"use client";

import { memo, useEffect, useRef } from "react";
import { mulberry32 } from "@/lib/colorPalette";
import { createGlowSprite, sizeCanvas } from "@/lib/canvasRuntime";

type Props = { colors: readonly string[]; compact: boolean; count?: number; opacity?: number };

type Mote = { x: number; y: number; size: number; color: number; speed: number; phase: number };

function ParticleSystem({ colors, compact, count, opacity = 0.5 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const random = mulberry32(55);
    const sprites = colors.map((color) => createGlowSprite(color, 18));
    const total = count ?? (compact ? 60 : 120);
    const motes: Mote[] = Array.from({ length: total }, () => ({
      x: 0,
      y: 0,
      size: 0.5 + random() * 1.3,
      color: Math.floor(random() * colors.length),
      speed: 0.008 + random() * 0.028,
      phase: random() * Math.PI * 2,
    }));
    let width = 1;
    let height = 1;
    let raf = 0;

    const place = (mote: Mote) => {
      mote.x = random() * width;
      mote.y = random() * height;
    };

    const resize = () => {
      const size = sizeCanvas(canvas, ctx, compact);
      width = size.w;
      height = size.h;
      for (const mote of motes) place(mote);
    };

    const loop = (t: number) => {
      raf = 0;
      if (document.visibilityState === "hidden") return;
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";
      for (const mote of motes) {
        mote.y -= mote.speed;
        if (mote.y < -4) place(mote);
        const x = mote.x + Math.sin(t * 0.0005 + mote.phase) * 7;
        const drawSize = mote.size * 7;
        ctx.globalAlpha = opacity * (0.22 + 0.18 * Math.sin(t * 0.0015 + mote.phase));
        ctx.drawImage(sprites[mote.color], x - drawSize / 2, mote.y - drawSize / 2, drawSize, drawSize);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      raf = requestAnimationFrame(loop);
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
      } else if (raf === 0) {
        raf = requestAnimationFrame(loop);
      }
    };

    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    if (document.visibilityState !== "hidden") {
      raf = requestAnimationFrame(loop);
    }

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      motes.length = 0;
    };
  }, [colors, compact, count, opacity]);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />;
}

export default memo(ParticleSystem);
