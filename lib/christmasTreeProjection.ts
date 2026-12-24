export const TREE_HEIGHT = 5.7;
export const TREE_BASE = 2.55;
export const TREE_OFFSET = -1.15;
export const TREE_ROOT_Y = -0.8;
export const TREE_CAMERA_FOV = 38;

export type TreeCamera = { camY: number; camZ: number; targetY: number };

export function treeCamera(width: number, height: number): TreeCamera {
  const wide = width / height > 1.25;
  return {
    camY: wide ? 2.65 : 2.25,
    camZ: wide ? 18.5 : width < 650 ? 23.5 : 14.6,
    targetY: wide ? 2.15 : 1.45,
  };
}

export function projectTreePoint(
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  camera: TreeCamera = treeCamera(width, height),
) {
  const { camY, camZ, targetY } = camera;
  const fy = targetY - camY;
  const fz = -camZ;
  const len = Math.hypot(fy, fz);
  const nfy = fy / len;
  const nfz = fz / len;
  const dy = y - camY;
  const dz = z - camZ;
  const viewZ = dy * nfy + dz * nfz;
  const viewY = dy * -nfz + dz * nfy;
  const tanHalf = Math.tan((TREE_CAMERA_FOV * Math.PI) / 360);
  const aspect = width / height;
  return {
    x: (x / (viewZ * tanHalf * aspect) * 0.5 + 0.5) * width,
    y: (0.5 - viewY / (viewZ * tanHalf) * 0.5) * height,
  };
}

type Span = { minX: number; maxX: number };

export type TreeSilhouette = {
  topY: number;
  bottomY: number;
  containsHead: (x: number, y: number, radius: number) => boolean;
};

function treeRadiusAt(worldY: number) {
  const bottom = TREE_OFFSET + TREE_ROOT_Y;
  const top = TREE_OFFSET + TREE_HEIGHT * 0.95 + TREE_ROOT_Y + 0.35;
  const h = Math.min(1, Math.max(0, (worldY - bottom) / (top - bottom)));
  const foliage = (TREE_BASE + 0.18) * (1 - h) ** 0.83 + 0.12;
  const starDistance = Math.abs(worldY - (TREE_OFFSET + TREE_HEIGHT + 0.45 + TREE_ROOT_Y));
  if (starDistance < 0.42) return Math.max(foliage, 0.4);
  return foliage;
}

export function treeSilhouette(width: number, height: number): TreeSilhouette {
  const camera = treeCamera(width, height);
  const points: { x: number; y: number }[] = [];
  const bottom = TREE_OFFSET + TREE_ROOT_Y - 0.15;
  const top = TREE_OFFSET + TREE_HEIGHT + 0.45 + TREE_ROOT_Y + 0.45;
  const steps = 64;
  const angles = 24;

  for (let s = 0; s <= steps; s += 1) {
    const worldY = bottom + (s / steps) * (top - bottom);
    const radius = treeRadiusAt(worldY);
    for (let a = 0; a < angles; a += 1) {
      const angle = (a / angles) * Math.PI * 2;
      points.push(
        projectTreePoint(
          Math.cos(angle) * radius,
          worldY,
          Math.sin(angle) * radius,
          width,
          height,
          camera,
        ),
      );
    }
  }

  let topY = Infinity;
  let bottomY = -Infinity;
  for (const point of points) {
    if (point.y < topY) topY = point.y;
    if (point.y > bottomY) bottomY = point.y;
  }

  const bins = 100;
  const minXs = new Array<number>(bins).fill(Infinity);
  const maxXs = new Array<number>(bins).fill(-Infinity);
  for (const point of points) {
    const bin = Math.min(
      bins - 1,
      Math.max(0, Math.floor(((point.y - topY) / Math.max(1, bottomY - topY)) * bins)),
    );
    if (point.x < minXs[bin]) minXs[bin] = point.x;
    if (point.x > maxXs[bin]) maxXs[bin] = point.x;
  }

  for (let bin = 0; bin < bins; bin += 1) {
    if (Number.isFinite(minXs[bin])) continue;
    let prev = bin - 1;
    while (prev >= 0 && !Number.isFinite(minXs[prev])) prev -= 1;
    let next = bin + 1;
    while (next < bins && !Number.isFinite(minXs[next])) next += 1;
    if (prev >= 0 && next < bins) {
      const t = (bin - prev) / (next - prev);
      minXs[bin] = minXs[prev] + (minXs[next] - minXs[prev]) * t;
      maxXs[bin] = maxXs[prev] + (maxXs[next] - maxXs[prev]) * t;
    } else if (prev >= 0) {
      minXs[bin] = minXs[prev];
      maxXs[bin] = maxXs[prev];
    } else if (next < bins) {
      minXs[bin] = minXs[next];
      maxXs[bin] = maxXs[next];
    }
  }

  const spans: Span[] = minXs.map((minX, i) => ({ minX, maxX: maxXs[i] }));
  const spanAt = (y: number) => {
    if (y < topY || y > bottomY) return null;
    const bin = Math.min(
      bins - 1,
      Math.max(0, Math.floor(((y - topY) / Math.max(1, bottomY - topY)) * bins)),
    );
    return spans[bin];
  };

  return {
    topY,
    bottomY,
    containsHead: (x, y, radius) => {
      const upper = spanAt(y - radius);
      const middle = spanAt(y);
      const lower = spanAt(y + radius);
      if (!upper || !middle || !lower) return false;
      const minX = Math.max(upper.minX, middle.minX, lower.minX);
      const maxX = Math.min(upper.maxX, middle.maxX, lower.maxX);
      return x - radius >= minX && x + radius <= maxX;
    },
  };
}
