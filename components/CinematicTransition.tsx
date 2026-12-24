"use client";

import { memo, useEffect, useRef, type MutableRefObject } from "react";
import { clamp, easeInOutCubic, hexToRgba } from "@/lib/animationEngine";
import { OPENING_PALETTE, mulberry32 } from "@/lib/colorPalette";
import { createGlowSprite, rgbaStyles, sizeCanvas } from "@/lib/canvasRuntime";

type Props = { progressRef: MutableRefObject<number>; compact: boolean };

type Streak = { x: number; y: number; delay: number; color: number; size: number };

function CinematicTransition({ progressRef, compact }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const random = mulberry32(23);
    const sprites = OPENING_PALETTE.map((color) => createGlowSprite(color, 18));
    const strokeStyles = rgbaStyles(OPENING_PALETTE, 0.6);
    let streaks: Streak[] = [];
    let width = 1;
    let height = 1;
    let raf = 0;

    const resize = () => {
      const size = sizeCanvas(canvas, ctx, compact);
      width = size.w;
      height = size.h;
      const total = compact ? 90 : 180;
      streaks = Array.from({ length: total }, () => ({
        x: random() * width,
        y: random() * height,
        delay: random() * 0.42,
        color: Math.floor(random() * OPENING_PALETTE.length),
        size: 0.5 + random() * 1.3,
      }));
    };

    const loop = () => {
      raf = 0;
      if (document.visibilityState === "hidden") return;
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, width, height);

      const progress = clamp(progressRef.current);
      if (progress > 0 && progress < 1) {
        const eased = easeInOutCubic(progress);
        ctx.globalCompositeOperation = "lighter";
        for (const streak of streaks) {
          const local = clamp((progress - streak.delay) / 0.6);
          if (local <= 0) continue;
          const x = streak.x + (width / 2 - streak.x) * eased;
          const y = streak.y + (height * 0.45 - streak.y) * eased;
          const tailX = x + (streak.x - width / 2) * 0.06;
          const tailY = y + (streak.y - height * 0.45) * 0.06;
          ctx.globalAlpha = Math.sin(local * Math.PI) * 0.7;
          ctx.strokeStyle = strokeStyles[streak.color];
          ctx.lineWidth = streak.size;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();
          const glowSize = 10 + streak.size * 4;
          ctx.drawImage(sprites[streak.color], x - glowSize / 2, y - glowSize / 2, glowSize, glowSize);
        }

        const glow = Math.sin(progress * Math.PI) * 0.13;
        const gradient = ctx.createRadialGradient(
          width / 2,
          height * 0.45,
          0,
          width / 2,
          height * 0.45,
          Math.max(width, height) * 0.4
        );
        gradient.addColorStop(0, hexToRgba("#b9faff", glow));
        gradient.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalAlpha = 1;
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
        ctx.globalCompositeOperation = "source-over";
      }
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
      streaks.length = 0;
    };
  }, [compact, progressRef]);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />;
}

export default memo(CinematicTransition);
