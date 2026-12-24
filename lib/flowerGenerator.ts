import { GARDEN_CHARS, GARDEN_PALETTE, mulberry32, pick } from "./colorPalette";

export type FlowerType = "rose" | "tulip" | "sunflower" | "daisy" | "lavender" | "wildflower";

export interface Glyph {
  dx: number;
  dy: number;
  char: string;
  color: string;
  size: number;
  delay: number;
  glow: number;
}

export const FLOWER_TYPES: FlowerType[] = ["rose", "tulip", "sunflower", "daisy", "lavender", "wildflower"];

function paletteFor(type: FlowerType): string[] {
  switch (type) {
    case "rose": return ["#ff5b6e", "#ff758f", "#ff8fa3", "#ffb3c1", "#e63946"];
    case "tulip": return ["#ffb3c6", "#ffc8dd", "#ffafcc", "#f15bb5", "#ffd6e0"];
    case "sunflower": return ["#ffd166", "#ffb703", "#ffca3a", "#ffe066", "#fb8500"];
    case "daisy": return ["#ffffff", "#f8f9fa", "#e9ecef", "#ffd166", "#ffe066"];
    case "lavender": return ["#b57edc", "#9d4edd", "#c77dff", "#7b2cbf", "#e0aaff"];
    default: return ["#4cc9f0", "#48cae4", "#90e0ef", "#c77dff", "#ffd166"];
  }
}

export function generateFlower(type: FlowerType, seed: number): Glyph[] {
  const r = mulberry32(seed);
  const pal = paletteFor(type);
  const glyphs: Glyph[] = [];
  const add = (dx: number, dy: number, char: string, color: string, size: number, delay: number, glow = 0) =>
    glyphs.push({ dx, dy, char, color, size, delay, glow });

  if (type === "rose") {
    const n = 150;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const a = t * Math.PI * 7 + r() * 0.22;
      const rad = 0.08 + t * 0.92 * (0.82 + r() * 0.25);
      const dx = Math.cos(a) * rad;
      const dy = Math.sin(a) * rad * 0.86;
      add(dx, dy, pick(["@", "#", "%", "*"], r()), pick(pal, r()), 0.75 + r() * 0.75, 0.12 + t * 0.75, 1 + r() * 4);
    }
    for (let i = 0; i < 22; i++) {
      const a = r() * Math.PI * 2;
      const rad = r() * 0.18;
      add(Math.cos(a) * rad, Math.sin(a) * rad, "@", "#ffd166", 0.7 + r() * 0.6, 0.2 + r() * 0.3, 3);
    }
  } else if (type === "tulip") {
    for (let p = 0; p < 3; p++) {
      const off = (p - 1) * 0.42;
      for (let i = 0; i < 48; i++) {
        const t = i / 48;
        const a = -Math.PI * 0.9 + t * Math.PI * 0.95;
        const dx = off * (0.5 + t) + Math.cos(a) * (0.42 + t * 0.16);
        const dy = -0.15 - Math.sin(a) * (0.5 + t * 0.4) - p * 0.05;
        add(dx, dy, pick(["@", "#", "%", "*", "+"], r()), pick(pal, r()), 0.7 + r() * 0.8, 0.15 + t * 0.6, 2 + r() * 4);
      }
    }
  } else if (type === "sunflower") {
    for (let i = 0; i < 110; i++) {
      const a = (i / 110) * Math.PI * 2 + r() * 0.06;
      const rad = 0.62 + r() * 0.45;
      add(Math.cos(a) * rad, Math.sin(a) * rad, pick(["*", "+", "=", "%"], r()), pick(pal, r()), 0.75 + r() * 0.8, 0.1 + (rad - 0.6) * 0.9, 1 + r() * 4);
    }
    for (let i = 0; i < 80; i++) {
      const a = r() * Math.PI * 2;
      const rad = Math.sqrt(r()) * 0.5;
      add(Math.cos(a) * rad, Math.sin(a) * rad, pick(["@", "#", "%", "0", "8"], r()), pick(["#8b4513", "#a0522d", "#ffd166", "#d4a373"], r()), 0.7 + r() * 0.7, 0.55 + r() * 0.35, 1);
    }
  } else if (type === "daisy") {
    for (let p = 0; p < 11; p++) {
      const a = (p / 11) * Math.PI * 2;
      for (let i = 0; i < 12; i++) {
        const t = i / 12;
        const spread = (t - 0.5) * 0.18;
        const rad = 0.45 + t * 0.55;
        const dx = Math.cos(a) * rad - Math.sin(a) * spread;
        const dy = Math.sin(a) * rad + Math.cos(a) * spread;
        add(dx, dy, pick(["@", "#", "*", "."], r()), pick(pal.slice(0, 3), r()), 0.7 + r() * 0.8, 0.12 + t * 0.6, 2 + r() * 5);
      }
    }
    for (let i = 0; i < 45; i++) {
      const a = r() * Math.PI * 2;
      const rad = Math.sqrt(r()) * 0.32;
      add(Math.cos(a) * rad, Math.sin(a) * rad, pick(["@", "#", "0"], r()), "#ffd166", 0.8 + r() * 0.6, 0.45 + r() * 0.4, 3);
    }
  } else if (type === "lavender") {
    for (let i = 0; i < 170; i++) {
      const t = i / 170;
      const y = -0.9 + t * 1.6;
      const width = 0.12 + 0.25 * Math.sin(t * Math.PI);
      const dx = (r() - 0.5) * width * 2;
      const dy = y + (r() - 0.5) * 0.06;
      add(dx, dy, pick(["@", "#", "%", "*", "+"], r()), pick(pal, r()), 0.6 + r() * 0.8, 0.12 + t * 0.7, 2 + r() * 5);
    }
  } else {
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      for (let i = 0; i < 20; i++) {
        const t = i / 20;
        const rad = 0.25 + t * 0.65;
        const spread = (t - 0.5) * 0.3;
        add(
          Math.cos(a) * rad - Math.sin(a) * spread,
          Math.sin(a) * rad + Math.cos(a) * spread,
          pick(["@", "#", "*", "+", "="], r()),
          pick(pal, r()),
          0.65 + r() * 0.75,
          0.1 + t * 0.65,
          2 + r() * 5
        );
      }
    }
    for (let i = 0; i < 24; i++) {
      const a = r() * Math.PI * 2;
      const rad = Math.sqrt(r()) * 0.2;
      add(Math.cos(a) * rad, Math.sin(a) * rad, "@", "#ffd166", 0.8, 0.5 + r() * 0.3, 4);
    }
  }
  return glyphs;
}

export const GARDEN_GLYPH_CHARS = GARDEN_CHARS;
export const GARDEN_COLORS_ALL = GARDEN_PALETTE;
