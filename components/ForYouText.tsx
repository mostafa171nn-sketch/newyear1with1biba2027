"use client";

import { memo, useEffect, useRef, type MutableRefObject } from "react";
import { clamp, easeOutCubic } from "@/lib/animationEngine";
import { createCoreSprite, sizeCanvas } from "@/lib/canvasRuntime";

type Props = { progressRef: MutableRefObject<number>; compact: boolean };

type Point = {
  x: number;
  y: number;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  size: number;
  alpha: number;
  color: number;
  delay: number;
  seed: number;
};

const COLORS = ["#f10d0d", "#8ef0ff", "#36d8ff"] as const;

function ForYouText({ progressRef, compact }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const sprites = COLORS.map((color) => createCoreSprite(color, 16));
    let points: Point[] = [];
    let width = 1;
    let height = 1;
    let raf = 0;
    let settled = false;
    let disposed = false;

    const build = () => {
      if (disposed) return;
      const size = sizeCanvas(canvas, ctx, compact);
      width = size.w;
      height = size.h;

      const offscreen = document.createElement("canvas");
      const fontSize = Math.round(Math.min(width * 0.13, compact ? 46 : 74));
      offscreen.width = Math.max(1, Math.round(width));
      offscreen.height = Math.max(1, Math.round(fontSize * 2.4));
      const offCtx = offscreen.getContext("2d", { willReadFrequently: true });
      if (!offCtx) return;
      offCtx.fillStyle = "#fff";
      offCtx.textAlign = "center";
      offCtx.textBaseline = "middle";
      offCtx.font = `500 ${fontSize}px Georgia, 'Times New Roman', serif`;
      offCtx.fillText("FOR YOU", offscreen.width / 2, offscreen.height * 0.42);
      offCtx.font = `${Math.round(fontSize * 0.55)}px Georgia, serif`;
      offCtx.fillText("♥", offscreen.width / 2 + fontSize * 2.35, offscreen.height * 0.48);

      const data = offCtx.getImageData(0, 0, offscreen.width, offscreen.height).data;
      const step = compact ? 3 : 2;
      const baseY = height * 0.79;
      const next: Point[] = [];
      for (let y = 0; y < offscreen.height; y += step) {
        for (let x = 0; x < offscreen.width; x += step) {
          const index = (y * offscreen.width + x) * 4;
          if (data[index + 3] < 45) continue;
          const angle = Math.random() * Math.PI * 2;
          const radius = Math.max(width, height) * (0.3 + Math.random() * 0.4);
          const sx = width / 2 + Math.cos(angle) * radius;
          const sy = height * 0.5 + Math.sin(angle) * radius;
          next.push({
            x: sx,
            y: sy,
            sx,
            sy,
            tx: x,
            ty: baseY + (y - offscreen.height * 0.42) * 0.9,
            size: step * (Math.random() > 0.78 ? 2.2 : 1.5),
            alpha: 0.6 + Math.random() * 0.4,
            color: Math.random() > 0.78 ? 0 : Math.random() > 0.5 ? 1 : 2,
            delay: 0.02 + (x / offscreen.width) * 0.42 + Math.random() * 0.12,
            seed: Math.random(),
          });
        }
      }
      points = next;
      settled = false;
    };

    const loop = (t: number) => {
      raf = 0;
      if (document.visibilityState === "hidden") return;

      const progress = clamp(progressRef.current);
      if (progress < 0.05) settled = false;
      if (progress >= 1 && settled) {
        raf = requestAnimationFrame(loop);
        return;
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, width, height);
      if (progress > 0) {
        ctx.globalCompositeOperation = "lighter";
        for (const point of points) {
          const local = clamp((progress - point.delay) / 0.62);
          if (local <= 0) continue;
          const eased = easeOutCubic(local);
          point.x = point.sx + (point.tx - point.sx) * eased;
          point.y = point.sy + (point.ty - point.sy) * eased + Math.sin(t * 0.0015 + point.seed * 20) * (1 - eased) * 5;
          ctx.globalAlpha = local * point.alpha * 0.9;
          ctx.drawImage(sprites[point.color], point.x - point.size / 2, point.y - point.size / 2, point.size, point.size);
        }
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.globalAlpha = 1;
      if (progress >= 1) settled = true;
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

    build();
    if (document.fonts?.ready) void document.fonts.ready.then(build);
    window.addEventListener("resize", build);
    document.addEventListener("visibilitychange", onVisibility);
    if (document.visibilityState !== "hidden") {
      raf = requestAnimationFrame(loop);
    }

    return () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", build);
      document.removeEventListener("visibilitychange", onVisibility);
      points.length = 0;
    };
  }, [compact, progressRef]);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />;
}

export default memo(ForYouText);
