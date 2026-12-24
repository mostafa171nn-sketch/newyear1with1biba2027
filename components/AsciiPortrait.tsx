"use client";

import { memo, useEffect, useRef, useState, type MutableRefObject } from "react";
import { clamp, easeOutCubic, hexToRgba, smoothstep } from "@/lib/animationEngine";
import { FIREWORK_PALETTE, mulberry32 } from "@/lib/colorPalette";
import { loadImage } from "@/lib/asciiConverter";
import { createGlowSprite, FrameBudget, sizeCanvas } from "@/lib/canvasRuntime";
import { SnowfallSystem } from "@/lib/snowfall";
import SantaHatSVG from "@/components/SantaHatSVG";

type Props = {
  progressRef: MutableRefObject<number>;
  cameraRef: MutableRefObject<number>;
  compact: boolean;
  src?: string;
};

type Fragment = {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  dx: number;
  dy: number;
  dw: number;
  dh: number;
  fromX: number;
  fromY: number;
  delay: number;
};

type Mote = { t: number; offset: number; size: number; speed: number; phase: number; depth: number; color: number };
type Rect = { x: number; y: number; w: number; h: number };

const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function roundedRectPath(ctx: CanvasRenderingContext2D, rect: Rect, radius: number) {
  const r = Math.min(radius, rect.w / 2, rect.h / 2);
  ctx.moveTo(rect.x + r, rect.y);
  ctx.lineTo(rect.x + rect.w - r, rect.y);
  ctx.arcTo(rect.x + rect.w, rect.y, rect.x + rect.w, rect.y + r, r);
  ctx.lineTo(rect.x + rect.w, rect.y + rect.h - r);
  ctx.arcTo(rect.x + rect.w, rect.y + rect.h, rect.x + rect.w - r, rect.y + rect.h, r);
  ctx.lineTo(rect.x + r, rect.y + rect.h);
  ctx.arcTo(rect.x, rect.y + rect.h, rect.x, rect.y + rect.h - r, r);
  ctx.lineTo(rect.x, rect.y + r);
  ctx.arcTo(rect.x, rect.y, rect.x + r, rect.y, r);
  ctx.closePath();
}

function pointOnRoundedRect(t: number, rect: Rect, radius: number) {
  const r = Math.min(radius, rect.w / 2, rect.h / 2);
  const straightWidth = Math.max(0, rect.w - 2 * r);
  const straightHeight = Math.max(0, rect.h - 2 * r);
  const arc = (Math.PI / 2) * r;
  const perimeter = 2 * (straightWidth + straightHeight) + 4 * arc;
  let distance = (((t % 1) + 1) % 1) * perimeter;

  if (distance < straightWidth) return { x: rect.x + r + distance, y: rect.y };
  distance -= straightWidth;
  if (distance < arc) {
    const angle = -Math.PI / 2 + distance / r;
    return { x: rect.x + rect.w - r + Math.cos(angle) * r, y: rect.y + r + Math.sin(angle) * r };
  }
  distance -= arc;
  if (distance < straightHeight) return { x: rect.x + rect.w, y: rect.y + r + distance };
  distance -= straightHeight;
  if (distance < arc) {
    const angle = distance / r;
    return { x: rect.x + rect.w - r + Math.cos(angle) * r, y: rect.y + rect.h - r + Math.sin(angle) * r };
  }
  distance -= arc;
  if (distance < straightWidth) return { x: rect.x + rect.w - r - distance, y: rect.y + rect.h };
  distance -= straightWidth;
  if (distance < arc) {
    const angle = Math.PI / 2 + distance / r;
    return { x: rect.x + r + Math.cos(angle) * r, y: rect.y + rect.h - r + Math.sin(angle) * r };
  }
  distance -= arc;
  if (distance < straightHeight) return { x: rect.x, y: rect.y + rect.h - r - distance };
  distance -= straightHeight;
  const angle = Math.PI + distance / r;
  return { x: rect.x + r + Math.cos(angle) * r, y: rect.y + r + Math.sin(angle) * r };
}

function drawSantaHat(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, tilt: number) {
  const brimWidth = size * 1.15;
  const brimHeight = size * 0.18;
  const coneHeight = size * 1.5;
  const pomRadius = size * 0.17;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  // Drop shadow beneath the hat
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = size * 0.12;

  // White fur brim with soft shading and subtle inner glow
  const brimGrad = ctx.createLinearGradient(
    -brimWidth / 2, brimHeight * 0.15 - size * 0.05,
    -brimWidth / 2, brimHeight * 1.15 + size * 0.05
  );
  brimGrad.addColorStop(0, "#ffffff");
  brimGrad.addColorStop(0.3, "#f5f5f5");
  brimGrad.addColorStop(0.5, "#e8e8e8");
  brimGrad.addColorStop(0.7, "#d0d0d0");
  brimGrad.addColorStop(1, "#b8b8b8");
  ctx.fillStyle = brimGrad;
  ctx.beginPath();
  roundedRectPath(ctx, { x: -brimWidth / 2, y: brimHeight * 0.15, w: brimWidth, h: brimHeight }, brimHeight / 2);
  ctx.fill();

  // Fur brim top edge highlight
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.lineWidth = size * 0.025;
  ctx.beginPath();
  ctx.moveTo(-brimWidth / 2 + brimHeight * 0.2, brimHeight * 0.15);
  ctx.lineTo(brimWidth / 2 - brimHeight * 0.2, brimHeight * 0.15);
  ctx.stroke();

  // Red fabric cone with deep shading and highlights
  const coneGrad = ctx.createLinearGradient(-brimWidth / 2, 0, brimWidth / 2, -coneHeight);
  coneGrad.addColorStop(0, "#a71d1a");    // very dark red - shadow area
  coneGrad.addColorStop(0.2, "#c43029"); // deep red - main area
  coneGrad.addColorStop(0.5, "#e4453c"); // bright red - lit area
  coneGrad.addColorStop(0.7, "#a71d1a"); // back to dark shadow
  coneGrad.addColorStop(1, "#7a1014"); // deep shadow
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(-brimWidth / 2, brimHeight * 0.15);
  // Left edge curves down toward drooping tip
  ctx.bezierCurveTo(-brimWidth / 2.4, brimHeight * 0.15 - coneHeight * 0.3, -brimWidth * 0.5, -coneHeight * 0.85, -brimWidth * 0.62, -coneHeight);
  // Tip droops toward the right
  ctx.bezierCurveTo(-brimWidth * 0.35, -coneHeight * 1.25, brimWidth * 0.15, -coneHeight * 0.95, brimWidth * 0.5, -coneHeight * 0.4);
  // Right edge returns to brim
  ctx.bezierCurveTo(brimWidth * 0.65, -coneHeight * 0.1, brimWidth / 2.1, brimHeight * 0.15, brimWidth / 2, brimHeight * 0.15);
  ctx.closePath();
  ctx.fill();

  // Subtle inner highlight on the cone for 3D effect
  ctx.beginPath();
  ctx.moveTo(-brimWidth / 2, brimHeight * 0.15);
  ctx.lineTo(0, -coneHeight * 0.4);
  ctx.lineTo(brimWidth / 2, brimHeight * 0.15);
  ctx.closePath();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
  ctx.lineWidth = size * 0.06;
  ctx.stroke();

  // Fabric fold highlight on left side of cone
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = size * 0.04;
  ctx.beginPath();
  ctx.moveTo(-brimWidth / 2.6, brimHeight * 0.15);
  ctx.bezierCurveTo(-brimWidth / 4.5, -coneHeight * 0.45, -brimWidth / 7, -coneHeight * 0.8, -brimWidth / 15, -coneHeight * 0.55);
  ctx.stroke();

  ctx.shadowBlur = 0;

  // Pom-pom at the drooping tip
  const pomGrad = ctx.createRadialGradient(
    brimWidth * 0.33, -coneHeight * 1.1 - pomRadius * 0.15, 0,
    brimWidth * 0.33, -coneHeight * 1.1 - pomRadius * 0.15, pomRadius
  );
  pomGrad.addColorStop(0, "#ffffff");
  pomGrad.addColorStop(0.3, "#f0f0f0");
  pomGrad.addColorStop(0.6, "#e0e0e0");
  pomGrad.addColorStop(1, "#a0a0a0");
  ctx.fillStyle = pomGrad;
  ctx.beginPath();
  ctx.arc(brimWidth * 0.32, -coneHeight * 1.08, pomRadius, 0, Math.PI * 2);
  ctx.fill();

  // Pom-pom subtle shadow
  ctx.fillStyle = "rgba(0,0,0,0.12)";
  ctx.beginPath();
  ctx.ellipse(brimWidth * 0.32, -coneHeight * 1.08 + pomRadius * 0.25, pomRadius * 0.7, pomRadius * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft shadow beneath the entire hat
  ctx.fillStyle = "rgba(0, 0, 0, 0.1)";
  ctx.beginPath();
  ctx.ellipse(0, size * 0.3, brimWidth * 1.2, size * 1.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function frameMetrics(layout: Rect, compact: boolean) {
  const padding = compact ? 8 : 13;
  const inner = { x: layout.x - 2, y: layout.y - 2, w: layout.w + 4, h: layout.h + 4 };
  const outer = {
    x: inner.x - padding,
    y: inner.y - padding,
    w: inner.w + padding * 2,
    h: inner.h + padding * 2,
  };
  return { inner, outer, radius: compact ? 9 : 14 };
}

function AsciiPortrait({ progressRef, cameraRef, compact, src = "/images/habiba.jpeg" }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sparkleRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const sparkle = sparkleRef.current;
    const stage = stageRef.current;
    if (!canvas || !sparkle || !stage) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    const sparkleCtx = sparkle.getContext("2d", { alpha: true });
    if (!ctx || !sparkleCtx) return;

    const sprites = FIREWORK_PALETTE.map((color) => createGlowSprite(color, 18));
    const budget = new FrameBudget();
    const frameSnow = new SnowfallSystem(compact ? 24 : 40);
    let motes: Mote[] = [];
    let raf = 0;
    let width = 1;
    let height = 1;
    let last = performance.now();
    let previousProgress = 0;
    let lightPulseAt = 0;
    let image: HTMLImageElement | null = null;
    let fragments: Fragment[] = [];
    let layout = { x: 0, y: 0, w: 1, h: 1 };
    let disposed = false;
    let settled = false;

    const load = async () => {
      try {
        const loaded = await loadImage(src);
        if (disposed) return;
        image = loaded;

        const boxWidth = width * 0.86;
        const boxHeight = height * 0.78;
        const scale = Math.min(boxWidth / loaded.naturalWidth, boxHeight / loaded.naturalHeight);
        const drawWidth = loaded.naturalWidth * scale;
        const drawHeight = loaded.naturalHeight * scale;
        const originX = (width - drawWidth) / 2;
        const originY = (height - drawHeight) / 2;
        layout = { x: originX, y: originY, w: drawWidth, h: drawHeight };

        const random = mulberry32(20261222);
        const columns = compact ? 10 : 14;
        const rows = Math.max(8, Math.round((columns * drawHeight) / drawWidth));
        const cellWidth = loaded.naturalWidth / columns;
        const cellHeight = loaded.naturalHeight / rows;
        const centerX = originX + drawWidth / 2;
        const centerY = originY + drawHeight / 2;
        const spreadX = width * 1.02;
        const spreadY = height * 1.02;
        fragments = [];

        for (let row = 0; row < rows; row++) {
          for (let column = 0; column < columns; column++) {
            const sx = Math.floor(column * cellWidth);
            const sy = Math.floor(row * cellHeight);
            const sw = Math.ceil((column + 1) * cellWidth) - sx;
            const sh = Math.ceil((row + 1) * cellHeight) - sy;
            fragments.push({
              sx,
              sy,
              sw,
              sh,
              dx: originX + (sx / loaded.naturalWidth) * drawWidth,
              dy: originY + (sy / loaded.naturalHeight) * drawHeight,
              dw: (sw / loaded.naturalWidth) * drawWidth,
              dh: (sh / loaded.naturalHeight) * drawHeight,
              fromX: centerX + (random() - 0.5) * spreadX,
              fromY: centerY + (random() - 0.5) * spreadY,
              delay: (row / rows) * 0.14 + (column / columns) * 0.06 + random() * 0.08,
            });
          }
        }
        settled = false;
        setError(false);
      } catch {
        if (!disposed) setError(true);
      }
    };

    const resize = () => {
      const size = sizeCanvas(canvas, ctx, compact);
      sizeCanvas(sparkle, sparkleCtx, compact);
      width = size.w;
      height = size.h;
      frameSnow.resize(width, height);
      const random = mulberry32(771);
      motes = Array.from({ length: compact ? 30 : 52 }, () => ({
        t: random(),
        offset: 4 + random() * 22,
        size: 0.45 + random() * 1.1,
        speed: 0.025 + random() * 0.05,
        phase: random() * Math.PI * 2,
        depth: random(),
        color: Math.floor(random() * FIREWORK_PALETTE.length),
      }));
      settled = false;
      void load();
    };

    const drawAmbientGlow = (progress: number, now: number) => {
      const { outer } = frameMetrics(layout, compact);
      const centerX = outer.x + outer.w / 2;
      const centerY = outer.y + outer.h / 2;
      const radius = Math.max(outer.w, outer.h) * 0.72;
      const age = lightPulseAt ? now - lightPulseAt : Infinity;
      const pulse = age < 1200 ? Math.sin(clamp(age / 1200) * Math.PI) : 0;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const glow = ctx.createRadialGradient(centerX, centerY, radius * 0.24, centerX, centerY, radius);
      glow.addColorStop(0, hexToRgba("#3fbfff", 0.035 + progress * 0.04 + pulse * 0.05));
      glow.addColorStop(0.55, hexToRgba("#2bb8ff", 0.02 + pulse * 0.02));
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(outer.x - outer.w * 0.3, outer.y - outer.h * 0.3, outer.w * 1.6, outer.h * 1.6);
      ctx.restore();
      ctx.globalCompositeOperation = "source-over";
    };

    const drawLighting = (progress: number, now: number) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(layout.x, layout.y, layout.w, layout.h);
      ctx.clip();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = 1;

      const drift = Math.sin(now * 0.0006);
      const sweepX = layout.x + layout.w * (0.36 + drift * 0.2);
      const sweepY = layout.y + layout.h * 0.42;
      const radius = Math.max(layout.w, layout.h) * 0.7;
      const sweep = ctx.createRadialGradient(sweepX, sweepY, 0, sweepX, sweepY, radius);
      sweep.addColorStop(0, hexToRgba("#8ef0ff", 0.045 + progress * 0.025));
      sweep.addColorStop(0.45, hexToRgba("#2bb8ff", 0.022));
      sweep.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = sweep;
      ctx.fillRect(layout.x, layout.y, layout.w, layout.h);

      const edgeX = layout.x + layout.w * (0.92 - drift * 0.05);
      const edgeY = layout.y + layout.h * 0.3;
      const edge = ctx.createRadialGradient(edgeX, edgeY, 0, edgeX, edgeY, radius * 0.55);
      edge.addColorStop(0, hexToRgba("#4de2ff", 0.055));
      edge.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = edge;
      ctx.fillRect(layout.x, layout.y, layout.w, layout.h);

      const age = lightPulseAt ? now - lightPulseAt : Infinity;
      if (age < 1200) {
        const pulse = Math.sin(clamp(age / 1200) * Math.PI) * 0.16;
        const pulseX = layout.x + layout.w * 0.5;
        const pulseY = layout.y + layout.h * 0.45;
        const flash = ctx.createRadialGradient(pulseX, pulseY, 0, pulseX, pulseY, radius);
        flash.addColorStop(0, hexToRgba("#d9fbff", pulse));
        flash.addColorStop(0.55, hexToRgba("#4de2ff", pulse * 0.4));
        flash.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = flash;
        ctx.fillRect(layout.x, layout.y, layout.w, layout.h);
      }

      ctx.restore();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };

    const frameBounds = (progress: number) => {
      const reveal = smoothstep(0.1, 0.72, progress);
      const entrance = easeOutCubic(reveal);
      const { inner, outer, radius } = frameMetrics(layout, compact);
      const centerX = outer.x + outer.w / 2;
      const centerY = outer.y + outer.h / 2;
      const scale = 0.985 + 0.015 * entrance;
      const scaleRect = (rect: Rect): Rect => ({
        x: centerX + (rect.x - centerX) * scale,
        y: centerY + (rect.y - centerY) * scale,
        w: rect.w * scale,
        h: rect.h * scale,
      });
      return { reveal, frameOuter: scaleRect(outer), frameInner: scaleRect(inner), frameRadius: radius * scale };
    };

    const drawFrame = (progress: number) => {
      const { reveal, frameOuter, frameInner, frameRadius } = frameBounds(progress);
      if (reveal <= 0) return;

      sparkleCtx.save();
      sparkleCtx.globalAlpha = reveal;

      // Outer frame - deep Christmas red gradient
      const redGrad = sparkleCtx.createLinearGradient(
        frameOuter.x,
        frameOuter.y,
        frameOuter.x + frameOuter.w,
        frameOuter.y + frameOuter.h
      );
      redGrad.addColorStop(0, "#dc3131");
      redGrad.addColorStop(0.5, "#ba2020");
      redGrad.addColorStop(1, "#4d0707");

      sparkleCtx.beginPath();
      roundedRectPath(sparkleCtx, frameOuter, frameRadius);
      roundedRectPath(sparkleCtx, frameInner, frameRadius);
      sparkleCtx.fillStyle = redGrad;
      sparkleCtx.fill("evenodd");

      // Gold inner accent edge
      sparkleCtx.strokeStyle = "#d4af37";
      sparkleCtx.lineWidth = 1.4;
      sparkleCtx.beginPath();
      roundedRectPath(sparkleCtx, frameInner, frameRadius);
      sparkleCtx.stroke();

      // Gold outer accent edge (subtle)
      sparkleCtx.strokeStyle = "rgba(212, 175, 55, 0.55)";
      sparkleCtx.lineWidth = 0.7;
      sparkleCtx.beginPath();
      roundedRectPath(sparkleCtx, frameOuter, frameRadius);
      sparkleCtx.stroke();

      // Subtle top-left highlight for depth
      sparkleCtx.strokeStyle = "rgba(212, 175, 55, 0.3)";
      sparkleCtx.lineWidth = 0.8;
      sparkleCtx.beginPath();
      roundedRectPath(sparkleCtx, {
        x: frameOuter.x + 1,
        y: frameOuter.y + 1,
        w: Math.max(1, frameOuter.w - 2),
        h: Math.max(1, frameOuter.h - 2),
      }, Math.max(1, frameRadius - 1));
      sparkleCtx.stroke();

// Santa hat positioned on the person's head - ~5px above head top
      // Using SVG for a realistic, resolution-independent hat
      const hatSize = Math.min(layout.w, layout.h) * 0.22;
      const hatX = layout.x + layout.w / 2 - hatSize / 2; // center above head
      const hatY = layout.y + layout.h * 0.1; // 10% from top = head area with ~5px spacing
      
      // Remove the old drawSantaHat canvas call
      // const hatSize = Math.min(layout.w, layout.h) * 0.24;
      // drawSantaHat(
      //   sparkleCtx,
      //   layout.x + layout.w / 2,
      //   layout.y + layout.h * 0.1,
      //   hatSize,
      //   0.16
      // );
      
      // Render the SVG hat component instead
      <SantaHatSVG
        xPercent={0.5}
        yPercent={0.1}
        hatSizePercent={22}
        tiltDegrees={0}
      />

      sparkleCtx.restore();
      sparkleCtx.globalAlpha = 1;
    };

    const drawSparkles = (dt: number, now: number, progress: number, quality: number) => {
      sparkleCtx.globalAlpha = 1;
      sparkleCtx.globalCompositeOperation = "source-over";
      sparkleCtx.clearRect(0, 0, width, height);

      drawFrame(progress);

      frameSnow.update(dt, now);
      const frame = frameBounds(progress);
      if (frame.reveal > 0) {
        const bandInset = Math.min(frame.frameInner.w, frame.frameInner.h) * 0.22;
        const centerRect: Rect = {
          x: frame.frameInner.x + bandInset,
          y: frame.frameInner.y + bandInset,
          w: Math.max(1, frame.frameInner.w - bandInset * 2),
          h: Math.max(1, frame.frameInner.h - bandInset * 2),
        };
        frameSnow.draw(sparkleCtx, frame.frameInner, {
          alpha: frame.reveal * 0.72,
          clipRule: 'evenodd',
          clip: (clipCtx) => {
            roundedRectPath(clipCtx, frame.frameInner, frame.frameRadius);
            roundedRectPath(clipCtx, centerRect, Math.max(1, frame.frameRadius - bandInset));
          },
        });
      }

      sparkleCtx.globalCompositeOperation = "lighter";
      const { outer, radius } = frameMetrics(layout, compact);
      const centerX = outer.x + outer.w / 2;
      const centerY = outer.y + outer.h / 2;

      for (let i = 0; i < motes.length; i++) {
        if (quality < 0.7 && i % 2 === 0) continue;
        const mote = motes[i];
        mote.t = (mote.t + (mote.speed * dt) / 1000) % 1;
        const point = pointOnRoundedRect(mote.t, outer, radius);
        const deltaX = point.x - centerX;
        const deltaY = point.y - centerY;
        const length = Math.hypot(deltaX, deltaY) || 1;
        const spread = mote.offset + Math.sin(now * 0.0006 + mote.phase) * 4;
        const x = point.x + (deltaX / length) * spread + Math.sin(now * 0.001 + mote.phase) * 2;
        const y = point.y + (deltaY / length) * spread + Math.cos(now * 0.001 + mote.phase) * 2;
        const size = mote.size * (5 + mote.depth * 7);
        const alpha =
          smoothstep(0.08, 0.6, progress) *
          (0.1 + 0.16 * progress) *
          (0.45 + mote.depth * 0.55) *
          (0.7 + 0.3 * Math.sin(now * 0.0014 + mote.phase));
        sparkleCtx.globalAlpha = clamp(alpha);
        sparkleCtx.drawImage(sprites[mote.color], x - size / 2, y - size / 2, size, size);
      }

      sparkleCtx.globalAlpha = 1;
      sparkleCtx.globalCompositeOperation = "source-over";
    };

    const loop = (now: number) => {
      raf = 0;
      if (document.visibilityState === "hidden") return;

      const dt = Math.min(34, Math.max(0, now - last));
      last = now;
      const quality = budget.sample(dt);
      const progress = clamp(progressRef.current);
      if (progress >= 1 && previousProgress < 1) lightPulseAt = now;
      previousProgress = progress;

      const settle = clamp(cameraRef.current);
      const amplitude = (compact ? 0.9 : 1.6) * (1 - settle * 0.35);
      const floatX = Math.round(Math.sin(now * 0.00032) * amplitude + Math.sin(now * 0.00011) * 0.5);
      const floatY = Math.round(Math.cos(now * 0.00027) * amplitude * 0.62);
      const scale = 0.985 + 0.015 * easeOutCubic(progress);
      stage.style.transform = `translate3d(${floatX}px, ${floatY}px, 0) scale(${scale.toFixed(4)})`;
      sparkle.style.transform = `translate3d(${-floatX * 1.4}px, ${-floatY * 1.2}px, 0)`;

      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      if (image) {
        drawAmbientGlow(progress, now);
        if (progress >= 1) {
          ctx.globalAlpha = 1;
          ctx.drawImage(image, layout.x, layout.y, layout.w, layout.h);
        } else {
          ctx.globalAlpha = 0.05 + clamp(progress / 0.85) * 0.2;
          ctx.drawImage(image, layout.x, layout.y, layout.w, layout.h);

          const fade = clamp((progress - 0.82) / 0.18);
          if (fade > 0) {
            ctx.globalAlpha = fade;
            ctx.drawImage(image, layout.x, layout.y, layout.w, layout.h);
          }

          const overlap = 0.6;
          for (const fragment of fragments) {
            const local = clamp((progress - fragment.delay) / 0.5);
            if (local <= 0) continue;
            const eased = easeInOutCubic(local);
            const alpha = local * (1 - fade);
            if (alpha <= 0) continue;
            const x = fragment.fromX + (fragment.dx - fragment.fromX) * eased;
            const y = fragment.fromY + (fragment.dy - fragment.fromY) * eased;
            const size = 0.82 + 0.18 * eased;
            const drawWidth = fragment.dw * size;
            const drawHeight = fragment.dh * size;
            ctx.globalAlpha = alpha;
            ctx.drawImage(
              image,
              fragment.sx,
              fragment.sy,
              fragment.sw,
              fragment.sh,
              x - (drawWidth - fragment.dw) / 2 - overlap,
              y - (drawHeight - fragment.dh) / 2 - overlap,
              drawWidth + overlap * 2,
              drawHeight + overlap * 2
            );
          }
        }
        drawLighting(progress, now);
        ctx.globalAlpha = 1;
      }

      drawSparkles(dt, now, progress, quality);
      if (progress >= 1) settled = true;
      raf = requestAnimationFrame(loop);
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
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
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      motes = [];
      fragments = [];
      image = null;
    };
  }, [cameraRef, compact, progressRef, src]);

  return (
    <div className="absolute inset-0" data-stage="portrait">
      <div ref={stageRef} className="absolute inset-0 will-change-transform" style={{ transformStyle: "preserve-3d" }}>
        <canvas ref={canvasRef} className="h-full w-full" aria-label="ASCII portrait of Habiba" />
        <canvas
          ref={sparkleRef}
          className="pointer-events-none absolute inset-0 h-full w-full"
          data-stage="portrait-particles"
          aria-hidden
        />
      </div>
      {error && (
        <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-white/60">
          Portrait not found. Place habiba.jpeg in public/images.
        </div>
      )}
    </div>
  );
}

export default memo(AsciiPortrait);
