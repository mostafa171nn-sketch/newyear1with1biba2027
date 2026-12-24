"use client";

import { memo, useEffect, useRef } from "react";
import { createGlowSprite, createCoreSprite, sizeCanvas } from "@/lib/canvasRuntime";

type Props = { compact: boolean };

type Rocket = {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: number;
  size: number;
  trail: { x: number; y: number }[];
};

type Spark = {
  active: boolean;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
  twinkle: number;
  drag: number;
  gravity: number;
};

const COLORS = ["#7df9ff", "#ffd36e", "#ff8fc7", "#9ad7ff", "#fff4c2", "#b8ffcf", "#c7a6ff"] as const;
const DURATION_MS = 7000;

function GiftFireworks({ compact }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const glowSprites = COLORS.map((c) => createGlowSprite(c, 40));
    const coreSprites = COLORS.map((c) => createCoreSprite(c, 18));
    const maxRockets = compact ? 6 : 10;
    const maxSparks = compact ? 420 : 900;
    const rockets: Rocket[] = Array.from({ length: maxRockets }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      targetY: 0,
      color: 0,
      size: 1,
      trail: [],
    }));
    const sparks: Spark[] = Array.from({ length: maxSparks }, () => ({
      active: false,
      x: 0,
      y: 0,
      prevX: 0,
      prevY: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 1,
      color: 0,
      twinkle: 0,
      drag: 0.985,
      gravity: 30,
    }));

    let width = 1;
    let height = 1;
    let raf = 0;
    let last = 0;
    let start = 0;
    let nextLaunch = 0;
    let rocketCursor = 0;
    let sparkCursor = 0;
    let running = true;

    const resize = () => {
      const size = sizeCanvas(canvas, ctx, compact);
      width = size.w;
      height = size.h;
    };

    const launchRocket = (now: number) => {
      const r = rockets[rocketCursor];
      rocketCursor = (rocketCursor + 1) % maxRockets;
      r.active = true;
      r.x = width * (0.12 + Math.random() * 0.76);
      r.y = height + 10;
      r.vx = (Math.random() - 0.5) * (compact ? 34 : 52);
      r.vy = -(compact ? 560 : 760) * (0.86 + Math.random() * 0.24);
      r.targetY = height * (0.14 + Math.random() * 0.24); // safely above midpoint
      r.color = Math.floor(Math.random() * COLORS.length);
      r.size = 0.78 + Math.random() * 0.7;
      r.trail.length = 0;

      const elapsed = now - start;
      const progress = Math.min(1, elapsed / DURATION_MS);
      const minGap = compact ? 260 : 220;
      const maxGap = compact ? 500 : 420;
      nextLaunch = now + minGap + Math.random() * (maxGap - minGap) * (0.85 + progress * 0.45);
    };

    const explode = (rocket: Rocket) => {
      const count = Math.floor((compact ? 34 : 60) * rocket.size * (0.85 + Math.random() * 0.35));
      for (let i = 0; i < count; i++) {
        const s = sparks[sparkCursor];
        sparkCursor = (sparkCursor + 1) % maxSparks;
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
        const speed = (compact ? 58 : 88) * (0.35 + Math.random() * 0.95) * rocket.size;
        s.active = true;
        s.x = rocket.x;
        s.y = rocket.y;
        s.prevX = rocket.x;
        s.prevY = rocket.y;
        s.vx = Math.cos(angle) * speed * (0.85 + Math.random() * 0.3);
        s.vy = Math.sin(angle) * speed * (0.72 + Math.random() * 0.35);
        s.maxLife = 950 + Math.random() * 950;
        s.life = s.maxLife;
        s.size = 1.2 + Math.random() * 1.9;
        s.color = rocket.color;
        s.twinkle = Math.random() * Math.PI * 2;
        s.drag = 0.982 + Math.random() * 0.008;
        s.gravity = (compact ? 28 : 38) * (0.75 + Math.random() * 0.5);
      }

      const inner = Math.floor(count * 0.35);
      for (let i = 0; i < inner; i++) {
        const s = sparks[sparkCursor];
        sparkCursor = (sparkCursor + 1) % maxSparks;
        const angle = Math.random() * Math.PI * 2;
        const speed = (compact ? 26 : 38) * (0.2 + Math.random() * 0.85);
        s.active = true;
        s.x = rocket.x;
        s.y = rocket.y;
        s.prevX = rocket.x;
        s.prevY = rocket.y;
        s.vx = Math.cos(angle) * speed;
        s.vy = Math.sin(angle) * speed;
        s.maxLife = 650 + Math.random() * 650;
        s.life = s.maxLife;
        s.size = 0.9 + Math.random() * 1.2;
        s.color = (rocket.color + 1 + Math.floor(Math.random() * 2)) % COLORS.length;
        s.twinkle = Math.random() * Math.PI * 2;
        s.drag = 0.978 + Math.random() * 0.006;
        s.gravity = (compact ? 22 : 30) * (0.8 + Math.random() * 0.4);
      }
    };

    const loop = (now: number) => {
      raf = 0;
      if (document.visibilityState === "hidden") return;

      const dtMs = Math.min(40, Math.max(8, now - last));
      const dt = dtMs / 1000;
      last = now;
      const elapsed = now - start;

      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, width, height);

      if (elapsed <= DURATION_MS && now >= nextLaunch) {
        launchRocket(now);
      }

      ctx.globalCompositeOperation = "lighter";
      let anyRocket = false;
      for (const r of rockets) {
        if (!r.active) continue;
        anyRocket = true;
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 11) r.trail.shift();

        // Natural rise: initial thrust-like velocity with gravity pulling back.
        r.vy += 120 * dt;
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.vx *= 0.995;

        if (r.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(r.trail[0].x, r.trail[0].y);
          for (let i = 1; i < r.trail.length; i++) ctx.lineTo(r.trail[i].x, r.trail[i].y);
          ctx.strokeStyle = COLORS[r.color];
          ctx.globalAlpha = 0.22;
          ctx.lineWidth = 1.5 * r.size;
          ctx.stroke();
        }

        ctx.globalAlpha = 0.92;
        const hs = 10 * r.size;
        ctx.drawImage(coreSprites[r.color], r.x - hs / 2, r.y - hs / 2, hs, hs);
        ctx.globalAlpha = 0.18;
        const hg = 22 * r.size;
        ctx.drawImage(glowSprites[r.color], r.x - hg / 2, r.y - hg / 2, hg, hg);

        // Explode after passing midpoint/target while still moving upward.
        if (r.y <= r.targetY && r.vy < -40) {
          r.active = false;
          explode(r);
        } else if (r.y < -30) {
          r.active = false;
        }
      }

      let anySpark = false;
      for (const s of sparks) {
        if (!s.active) continue;
        s.life -= dtMs;
        if (s.life <= 0) {
          s.active = false;
          continue;
        }
        anySpark = true;
        const p = s.life / s.maxLife;
        s.prevX = s.x;
        s.prevY = s.y;
        s.vx *= s.drag;
        s.vy *= s.drag;
        s.vy += s.gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;

        const tw = 0.75 + 0.25 * Math.sin((1 - p) * 18 + s.twinkle);
        const alpha = Math.min(1, p * 1.35) * tw * 0.82;
        if (alpha <= 0.01) continue;

        // subtle trail segment
        ctx.strokeStyle = COLORS[s.color];
        ctx.globalAlpha = alpha * 0.25;
        ctx.lineWidth = Math.max(0.8, s.size * 0.45);
        ctx.beginPath();
        ctx.moveTo(s.prevX, s.prevY);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();

        ctx.globalAlpha = alpha;
        const size = s.size * (6 + (1 - p) * 2);
        ctx.drawImage(glowSprites[s.color], s.x - size / 2, s.y - size / 2, size, size);
        if (p > 0.45) {
          ctx.globalAlpha = alpha * 0.72;
          const cs = s.size * 2.6;
          ctx.drawImage(coreSprites[s.color], s.x - cs / 2, s.y - cs / 2, cs, cs);
        }
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";

      const canLaunchMore = elapsed <= DURATION_MS;
      if (running && (canLaunchMore || anyRocket || anySpark)) {
        raf = requestAnimationFrame(loop);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
      } else if (raf === 0 && running) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    raf = requestAnimationFrame((now) => {
      start = now;
      last = now;
      nextLaunch = now + 180;
      // Seed a first launch quickly so celebration begins as page appears.
      launchRocket(now);
      nextLaunch = now + (compact ? 320 : 260);
      loop(now);
    });

    return () => {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [compact]);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-[15] h-full w-full" aria-hidden />;
}

export default memo(GiftFireworks);
