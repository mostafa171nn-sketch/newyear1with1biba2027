export const OPENING_PALETTE = [
  "#d8ffff",
  "#b9faff",
  "#8ef0ff",
  "#62e6ff",
  "#36d8ff",
  "#19bfff",
  "#1488ff",
  "#0b4d9c",
] as const;

export const FIREWORK_PALETTE = [
  "#d9fbff",
  "#8ef0ff",
  "#4de2ff",
  "#2bb8ff",
  "#5b8cff",
  "#8b7dff",
  "#b9c9ff",
  "#7ff5df",
] as const;

export const GARDEN_COOL_PALETTE = [
  "#8ef0ff",
  "#5ddcff",
  "#3fbfff",
  "#6f8dff",
  "#a78bfa",
  "#c4b5fd",
  "#e0f7ff",
  "#67e8f9",
  "#99f6e4",
] as const;

export const GARDEN_LEAF_PALETTE = [
  "#1b7f5a",
  "#2ec4b6",
  "#3f9b8a",
  "#1f6f78",
] as const;

export const GARDEN_PALETTE = [

  "#ff5b6e",
  "#ff8fa3",
  "#ffd1dc",
  "#c77dff",
  "#9d4edd",
  "#7b2cbf",
  "#ffd166",
  "#ff9f1c",
  "#4cc9f0",
  "#48cae4",
  "#ffffff",
  "#2ec4b6",
  "#52b788",
  "#74c69d",
  "#95d5b2",
  "#1b7f5a",
] as const;

export const PORTRAIT_CHARS = "@#%*+=-:.";

export const GARDEN_CHARS = "@#%*+=-.:; /\\|&$0123456789".replace(/\s+/g, "");

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick<T>(arr: readonly T[], r: number): T {
  return arr[Math.floor(r * arr.length) % arr.length];
}
