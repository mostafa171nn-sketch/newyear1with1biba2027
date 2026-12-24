import { GARDEN_COOL_PALETTE, GARDEN_LEAF_PALETTE, mulberry32, pick } from "./colorPalette";
import type { FlowerType, Glyph } from "./flowerGenerator";

export interface GardenFlower {
  x: number;
  y: number;
  scale: number;
  depth: number;
  type: FlowerType;
  delay: number;
  sway: number;
  phase: number;
  glyphs: Glyph[];
  stem: Glyph[];
  leaves: Glyph[];
}

export type VectorFlowerKind = "rose" | "tulip" | "daisy" | "lavender" | "wildflower" | "bluebell";

export interface VectorFlower {
  x: number;
  y: number;
  depth: number;
  scale: number;
  stemHeight: number;
  lean: number;
  kind: VectorFlowerKind;
  color: number;
  center: number;
  leaf: number;
  petalCount: number;
  delay: number;
  sway: number;
  phase: number;
  glow: number;
}

export interface VectorBlade {
  x: number;
  y: number;
  height: number;
  lean: number;
  width: number;
  color: number;
  delay: number;
  phase: number;
}

export interface VectorStar {
  x: number;
  y: number;
  size: number;
  color: number;
  phase: number;
  speed: number;
}

export interface VectorGardenData {
  flowers: VectorFlower[];
  blades: VectorBlade[];
  stars: VectorStar[];
  bladesByColor: VectorBlade[][];
}

const KINDS: VectorFlowerKind[] = ["rose", "tulip", "daisy", "lavender", "wildflower", "bluebell"];
const PETAL_COUNTS: Record<VectorFlowerKind, number> = {
  rose: 12,
  tulip: 5,
  daisy: 10,
  lavender: 14,
  wildflower: 6,
  bluebell: 5,
};

export function generateGarden(width: number, height: number, compact = false, seed = 42): VectorGardenData {
  const random = mulberry32(seed);
  const flowerCount = compact ? 96 : 168;
  const bladeCount = compact ? 130 : 230;
  const starCount = compact ? 76 : 132;
  const layers = 5;
  const flowers: VectorFlower[] = [];

  for (let i = 0; i < flowerCount; i++) {
    const layer = i % layers;
    const depth = layer / (layers - 1);
    const scale = (compact ? 11 : 15) * (0.5 + depth * 0.95) * (0.78 + random() * 0.44);
    const stemHeight = scale * (2.1 + random() * 1.5);
    const kind = pick(KINDS, random());
    flowers.push({
      x: random() * width,
      y: height * (0.45 + depth * 0.49) + (random() - 0.5) * height * 0.025,
      depth,
      scale,
      stemHeight,
      lean: (random() - 0.5) * scale * 1.4,
      kind,
      color: Math.floor(random() * GARDEN_COOL_PALETTE.length),
      center: random() > 0.62 ? 6 : 7,
      leaf: Math.floor(random() * GARDEN_LEAF_PALETTE.length),
      petalCount: PETAL_COUNTS[kind],
      delay: 0.05 + (1 - depth) * 0.22 + random() * 0.45,
      sway: 0.55 + random() * 1.15,
      phase: random() * Math.PI * 2,
      glow: 0.08 + depth * 0.07 + random() * 0.05,
    });
  }

  flowers.sort((a, b) => a.depth - b.depth);

  const blades: VectorBlade[] = [];
  const bladesByColor: VectorBlade[][] = Array.from({ length: GARDEN_LEAF_PALETTE.length }, () => []);
  for (let i = 0; i < bladeCount; i++) {
    const depth = random();
    const blade: VectorBlade = {
      x: random() * width,
      y: height * (0.56 + depth * 0.44),
      height: (7 + random() * 22) * (0.55 + depth * 0.8),
      lean: (random() - 0.5) * 18,
      width: 0.6 + random() * 0.8,
      color: Math.floor(random() * GARDEN_LEAF_PALETTE.length),
      delay: 0.3 + random() * 0.42,
      phase: random() * Math.PI * 2,
    };
    blades.push(blade);
    bladesByColor[blade.color].push(blade);
  }

  const stars: VectorStar[] = [];
  for (let i = 0; i < starCount; i++) {
    stars.push({
      x: random() * width,
      y: height * (0.12 + random() * 0.58),
      size: 0.45 + random() * 1.1,
      color: Math.floor(random() * GARDEN_COOL_PALETTE.length),
      phase: random() * Math.PI * 2,
      speed: 0.00035 + random() * 0.00075,
    });
  }

  return { flowers, blades, stars, bladesByColor };
}
