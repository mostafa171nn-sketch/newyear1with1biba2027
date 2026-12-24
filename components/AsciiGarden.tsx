"use client";

import { memo, useEffect, useRef, type MutableRefObject } from "react";
import { clamp, easeOutCubic, hexToRgba, smoothstep } from "@/lib/animationEngine";
import { GARDEN_COOL_PALETTE, GARDEN_LEAF_PALETTE } from "@/lib/colorPalette";
import { createCoreSprite, createGlowSprite, FrameBudget, rgbaStyles, sizeCanvas } from "@/lib/canvasRuntime";
import { SnowfallSystem } from "@/lib/snowfall";
import { treeSilhouette, type TreeSilhouette } from "@/lib/christmasTreeProjection";
import {
  generateGarden,
  type VectorFlower,
  type VectorFlowerKind,
  type VectorGardenData,
} from "@/lib/gardenGenerator";

type Props = { progressRef: MutableRefObject<number>; compact: boolean };

const TAU = Math.PI * 2;
const SPRITE_SIZE = 96;
const SPRITE_HALF = SPRITE_SIZE / 2;

function petal(ctx: CanvasRenderingContext2D, length: number, width: number, fill: string) {
  ctx.beginPath();
  ctx.moveTo(0, -1);
  ctx.bezierCurveTo(-width * 0.78, -length * 0.3, -width * 0.6, -length * 0.86, 0, -length);
  ctx.bezierCurveTo(width * 0.6, -length * 0.86, width * 0.78, -length * 0.3, 0, -1);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function headSprite(kind: VectorFlowerKind, color: string, center: string, count: number) {
  const sprite = document.createElement("canvas");
  sprite.width = SPRITE_SIZE;
  sprite.height = SPRITE_SIZE;
  const ctx = sprite.getContext("2d");
  if (!ctx) return sprite;

  ctx.translate(SPRITE_HALF, SPRITE_HALF);
  ctx.shadowColor = hexToRgba(color, 0.45);
  ctx.shadowBlur = 5;
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = hexToRgba(color, 0.5);

  if (kind === "rose") {
    for (let ring = 0; ring < 3; ring++) {
      const ringCount = Math.max(5, count - ring * 2);
      const offset = 9 + ring * 8;
      for (let i = 0; i < ringCount; i++) {
        ctx.save();
        ctx.rotate((i / ringCount) * TAU + ring * 0.42);
        ctx.translate(0, -offset * 0.28);
        petal(ctx, 22 - ring * 3, 9 - ring * 1.6, hexToRgba(color, 0.6 + ring * 0.11));
        ctx.restore();
      }
    }
  } else if (kind === "tulip") {
    for (let i = 0; i < count; i++) {
      const angle = -1.02 + (i / Math.max(1, count - 1)) * 2.04;
      ctx.save();
      ctx.rotate(angle);
      ctx.translate(0, 7);
      petal(ctx, 30, 12, hexToRgba(color, 0.7 + (i % 2) * 0.1));
      ctx.restore();
    }
  } else if (kind === "daisy") {
    for (let i = 0; i < count; i++) {
      ctx.save();
      ctx.rotate((i / count) * TAU);
      petal(ctx, 27, 6.4, hexToRgba(color, 0.78));
      ctx.restore();
    }
  } else if (kind === "lavender") {
    ctx.strokeStyle = hexToRgba(color, 0.4);
    ctx.beginPath();
    ctx.moveTo(0, 28);
    ctx.lineTo(0, -26);
    ctx.stroke();
    for (let i = 0; i < count; i++) {
      const t = i / Math.max(1, count - 1);
      const y = -25 + t * 50;
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (3 + Math.sin(t * Math.PI) * 4);
      ctx.beginPath();
      ctx.ellipse(x, y, 4.4, 6.2, side * 0.32, 0, TAU);
      ctx.fillStyle = hexToRgba(color, 0.7 + t * 0.16);
      ctx.fill();
    }
  } else if (kind === "bluebell") {
    for (let i = 0; i < count; i++) {
      ctx.save();
      ctx.rotate((i / count) * TAU);
      ctx.translate(0, -9);
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.bezierCurveTo(-8, 11, -4, 20, 0, 23);
      ctx.bezierCurveTo(4, 20, 8, 11, 7, 0);
      ctx.closePath();
      ctx.fillStyle = hexToRgba(color, 0.76);
      ctx.fill();
      ctx.restore();
    }
  } else {
    for (let i = 0; i < count; i++) {
      ctx.save();
      ctx.rotate((i / count) * TAU);
      petal(ctx, 24, 10, hexToRgba(color, 0.76));
      ctx.restore();
    }
  }

  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(0, 0, kind === "lavender" ? 4 : 8, 0, TAU);
  ctx.fillStyle = hexToRgba(center, 0.88);
  ctx.fill();
  return sprite;
}

function AsciiGarden({ progressRef, compact }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const budget = new FrameBudget();
    const snow = new SnowfallSystem(compact ? 120 : 220);
    const glowSprites = GARDEN_COOL_PALETTE.map((color) => createGlowSprite(color, 48));
    const starSprites = GARDEN_COOL_PALETTE.map((color) => createCoreSprite(color, 14));
    const leafStyles = rgbaStyles(GARDEN_LEAF_PALETTE, 0.42);
    const leafStrongStyles = rgbaStyles(GARDEN_LEAF_PALETTE, 0.62);
    const headCache = new Map<string, HTMLCanvasElement>();

    let garden: VectorGardenData = generateGarden(1, 1, compact);
    let silhouette: TreeSilhouette = treeSilhouette(1, 1);
    let hiddenFlowers = new Set<number>();
    let width = 1;
    let height = 1;
    let raf = 0;
    let last = performance.now();

    const getHead = (flower: VectorFlower) => {
      const key = `${flower.kind}-${flower.color}-${flower.center}`;
      let sprite = headCache.get(key);
      if (!sprite) {
        sprite = headSprite(
          flower.kind,
          GARDEN_COOL_PALETTE[flower.color],
          GARDEN_COOL_PALETTE[flower.center],
          flower.petalCount
        );
        headCache.set(key, sprite);
      }
      return sprite;
    };

    const resize = () => {
      const size = sizeCanvas(canvas, ctx, compact);
      width = size.w;
      height = size.h;
      garden = generateGarden(width, height, compact);
      silhouette = treeSilhouette(width, height);
      hiddenFlowers = new Set<number>();
      for (let i = 0; i < garden.flowers.length; i += 1) {
        const flower = garden.flowers[i];
        const headX = flower.x + flower.lean;
        const headY = flower.y - flower.stemHeight;
        const headRadius = flower.scale * 1.075 + 6;
        if (silhouette.containsHead(headX, headY, headRadius)) hiddenFlowers.add(i);
      }
      snow.resize(width, height);
    };

    const loop = (now: number) => {
      raf = 0;
      if (document.visibilityState === "hidden") return;

      const dt = Math.min(34, Math.max(0, now - last));
      last = now;
      const quality = budget.sample(dt);
      const progress = clamp(progressRef.current);
      snow.update(dt, now);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, width, height);

      if (progress > 0.015) {
        ctx.globalCompositeOperation = "lighter";
        const starStep = quality < 0.62 ? 2 : 1;
        for (let i = 0; i < garden.stars.length; i += starStep) {
          const star = garden.stars[i];
          const twinkle = 0.5 + 0.5 * Math.sin(now * star.speed + star.phase);
          const size = star.size * 7;
          ctx.globalAlpha = 0.08 + twinkle * 0.14;
          ctx.drawImage(starSprites[star.color], star.x - size / 2, star.y - size / 2, size, size);
        }
        ctx.globalCompositeOperation = "source-over";
      }

      ctx.lineCap = "round";
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 0.9;
      for (let colorIndex = 0; colorIndex < garden.bladesByColor.length; colorIndex++) {
        ctx.strokeStyle = leafStyles[colorIndex];
        ctx.beginPath();
        for (let i = 0; i < garden.bladesByColor[colorIndex].length; i++) {
          const blade = garden.bladesByColor[colorIndex][i];
          const local = smoothstep(blade.delay, blade.delay + 0.32, progress);
          if (local <= 0.01) continue;
          const sway = Math.sin(now * 0.0008 + blade.phase) * 4 * local;
          const tipX = blade.x + blade.lean + sway;
          const tipY = blade.y - blade.height * local;
          ctx.moveTo(blade.x, blade.y);
          ctx.quadraticCurveTo(
            blade.x + blade.lean * 0.45 + sway * 0.4,
            blade.y - blade.height * local * 0.55,
            tipX,
            tipY
          );
        }
        ctx.stroke();
      }

      for (let i = 0; i < garden.flowers.length; i++) {
        if (hiddenFlowers.has(i)) continue;
        const flower = garden.flowers[i];
        const start = Math.max(0, flower.delay * 0.92 - 0.05);
        const growth = smoothstep(start, start + 0.5, progress);
        if (growth <= 0.01) continue;

        const eased = easeOutCubic(growth);
        const sway = Math.sin(now * 0.0007 * flower.sway + flower.phase) * (1.8 + flower.depth * 4.6) * eased;
        const headX = flower.x + flower.lean + sway;
        const headY = flower.y - flower.stemHeight * eased;

        ctx.globalAlpha = 0.42 + flower.depth * 0.38;
        ctx.strokeStyle = leafStrongStyles[flower.leaf];
        ctx.lineWidth = Math.max(0.75, flower.scale * 0.08);
        ctx.beginPath();
        ctx.moveTo(flower.x, flower.y);
        ctx.quadraticCurveTo(
          flower.x + flower.lean * 0.45 + sway * 0.35,
          flower.y - flower.stemHeight * eased * 0.52,
          headX,
          headY
        );
        ctx.stroke();

        if (growth > 0.28) {
          ctx.fillStyle = leafStyles[flower.leaf];
          for (let sideIndex = 0; sideIndex < 2; sideIndex++) {
            const side = sideIndex === 0 ? -1 : 1;
            const fraction = 0.3 + sideIndex * 0.24;
            const leafX = flower.x + flower.lean * fraction + sway * fraction * 0.6;
            const leafY = flower.y - flower.stemHeight * eased * fraction;
            const leafLength = flower.scale * (0.85 + fraction * 0.5);
            ctx.beginPath();
            ctx.moveTo(leafX, leafY);
            ctx.quadraticCurveTo(
              leafX + side * leafLength * 0.7,
              leafY - leafLength * 0.35,
              leafX + side * leafLength,
              leafY - leafLength * 0.78
            );
            ctx.quadraticCurveTo(
              leafX + side * leafLength * 0.24,
              leafY - leafLength * 0.48,
              leafX,
              leafY
            );
            ctx.closePath();
            ctx.fill();
          }
        }

        const headScale = eased * (0.68 + eased * 0.32);
        if (quality > 0.62 || flower.depth > 0.45) {
          const glowSize = flower.scale * 2.8 * headScale;
          ctx.globalAlpha = flower.glow * headScale;
          ctx.drawImage(glowSprites[flower.color], headX - glowSize / 2, headY - glowSize / 2, glowSize, glowSize);
        }

        const sprite = getHead(flower);
        const drawSize = flower.scale * 2.15 * headScale;
        ctx.globalAlpha = (0.58 + flower.depth * 0.42) * Math.min(1, growth * 1.35);
        ctx.drawImage(sprite, headX - drawSize / 2, headY - drawSize / 2, drawSize, drawSize);

        const emergence = Math.sin(growth * Math.PI);
        if (emergence > 0.03 && (quality > 0.64 || flower.depth > 0.5)) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          for (let moteIndex = 0; moteIndex < 2; moteIndex++) {
            const angle = now * 0.0014 * (moteIndex === 0 ? 1 : -1) + flower.phase + moteIndex * Math.PI;
            const radius = flower.scale * (0.7 + flower.depth * 0.5);
            const moteX = headX + Math.cos(angle) * radius;
            const moteY = headY + Math.sin(angle) * radius * 0.62;
            const moteSize = flower.scale * 0.34;
            ctx.globalAlpha = emergence * (0.16 + flower.depth * 0.2);
            ctx.drawImage(starSprites[flower.color], moteX - moteSize / 2, moteY - moteSize / 2, moteSize, moteSize);
          }
          ctx.restore();
        }
      }

      if (progress < 0.98 && progress > 0) {
        const veil = 1 - smoothstep(0.7, 1, progress);
        ctx.globalAlpha = 1;
        ctx.fillStyle = hexToRgba("#000000", veil * 0.22);
        ctx.fillRect(0, 0, width, height);
      }

      snow.draw(ctx, { x: 0, y: 0, w: width, h: height }, { alpha: 0.82 });
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(loop);
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        last = performance.now();
      } else if (raf === 0) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    if (document.visibilityState !== "hidden") {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      headCache.clear();
      hiddenFlowers.clear();
      garden.flowers.length = 0;
      garden.blades.length = 0;
      garden.stars.length = 0;
    };
  }, [compact, progressRef]);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" data-stage="garden" aria-label="Animated cool-color flower garden" />;
}

export default memo(AsciiGarden);
