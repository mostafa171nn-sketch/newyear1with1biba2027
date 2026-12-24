import * as THREE from "three";
import { mulberry32 } from "./colorPalette";

export const STAGES = [
  { start: 0.0, span: 0.26 },
  { start: 0.2, span: 0.14 },
  { start: 0.3, span: 0.22 },
  { start: 0.5, span: 0.2 },
  { start: 0.66, span: 0.16 },
  { start: 0.8, span: 0.1 },
  { start: 0.88, span: 0.12 },
] as const;

const TAU = Math.PI * 2;
const FLOWER_COLORS = [0xf4c2c2, 0xf8bbd9, 0xa8d8ea, 0xbde3f8, 0xe8c8f0, 0xd9e6fb];
const PINK_BLUE_FLOWER_COLORS = [0xf4c2c2, 0xa8d8ea, 0xf8bbd9, 0xbde3f8, 0xe8c8f0, 0xd9e6fb, 0xf4c2c2, 0xa8d8ea];
const PINK_BLUE_TIP_COLORS = [0xfde2e4, 0xe4f7fe, 0xf0efff, 0xdff8ff];
const WRAPPER_BOTTOM = -1.3;
const WRAPPER_TOP = 0.82;
const WRAPPER_BASE_RADIUS = 0.27;
const WRAPPER_TOP_RADIUS = 0.76;
const WRAPPER_DEPTH = 0.64;

function wrapperRadiusAt(t: number): number {
  const eased = Math.pow(THREE.MathUtils.clamp(t, 0, 1), 0.96);
  return WRAPPER_BASE_RADIUS + (WRAPPER_TOP_RADIUS - WRAPPER_BASE_RADIUS) * eased;
}

interface AnimTarget {
  obj: THREE.Object3D;
  fromPos: THREE.Vector3;
  toPos: THREE.Vector3;
  fromScale: number;
  toScale: number;
  fromRot: THREE.Euler;
  toRot: THREE.Euler;
  stage: number;
  delay: number;
  instance?: { mesh: THREE.InstancedMesh; index: number };
}

export type BouquetVariant = "white" | "pink-blue";

export interface BouquetModel {
  scene: THREE.Group;
  lights: THREE.Group;
  animatables: AnimTarget[];
  wrapper: THREE.Mesh;
  bow: THREE.Group;
  butterfly: THREE.Group;
  flowerCount: number;
  petalInstances: THREE.InstancedMesh[];
}

function createShellGeometry(
  length: number,
  width: number,
  thickness: number,
  cup: number,
  color: THREE.Color,
  tipColor: THREE.Color
): THREE.BufferGeometry {
  const acrossSegments = 14;
  const lengthSegments = 20;
  const rowSize = acrossSegments + 1;
  const surfaceSize = rowSize * (lengthSegments + 1);
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const addSurface = (back: boolean) => {
    for (let j = 0; j <= lengthSegments; j++) {
      const t = j / lengthSegments;
      const sine = Math.sin(Math.PI * t);
      const halfWidth = width * Math.pow(Math.max(0, sine), 0.74) * (0.76 + t * 0.3);

      for (let i = 0; i <= acrossSegments; i++) {
        const across = (i / acrossSegments) * 2 - 1;
        const centerBow = 0.045 * sine;
        const cupDepth = cup * sine * (1 - across * across);
        const edgeCurl = -0.025 * sine * across * across;
        const z = centerBow + cupDepth + edgeCurl - (back ? thickness : 0);
        positions.push(across * halfWidth, t * length, z);

        const petalColor = color.clone().lerp(tipColor, 0.08 + t * 0.38);
        const edgeShade = 1 - Math.abs(across) * 0.075;
        petalColor.multiplyScalar(edgeShade * (back ? 0.82 : 1));
        colors.push(petalColor.r, petalColor.g, petalColor.b);
      }
    }
  };

  addSurface(false);
  addSurface(true);

  for (let j = 0; j < lengthSegments; j++) {
    for (let i = 0; i < acrossSegments; i++) {
      const a = j * rowSize + i;
      const b = a + 1;
      const c = a + rowSize;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
      indices.push(surfaceSize + a, surfaceSize + d, surfaceSize + b);
      indices.push(surfaceSize + a, surfaceSize + c, surfaceSize + d);
    }
  }

  for (let j = 0; j < lengthSegments; j++) {
    const left = j * rowSize;
    const nextLeft = left + rowSize;
    const right = left + acrossSegments;
    const nextRight = nextLeft + acrossSegments;
    indices.push(left, nextLeft, surfaceSize + nextLeft, left, surfaceSize + nextLeft, surfaceSize + left);
    indices.push(right, surfaceSize + right, surfaceSize + nextRight, right, surfaceSize + nextRight, nextRight);
  }

  for (let i = 0; i < acrossSegments; i++) {
    const front = lengthSegments * rowSize + i;
    const nextFront = front + 1;
    const back = surfaceSize + front;
    const nextBack = back + 1;
    indices.push(front, nextFront, nextBack, front, nextBack, back);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createBladeGeometry(length: number, width: number, thickness: number): THREE.BufferGeometry {
  const acrossSegments = 10;
  const lengthSegments = 18;
  const rowSize = acrossSegments + 1;
  const surfaceSize = rowSize * (lengthSegments + 1);
  const positions: number[] = [];
  const indices: number[] = [];

  for (let side = 0; side < 2; side++) {
    for (let j = 0; j <= lengthSegments; j++) {
      const t = j / lengthSegments;
      const halfWidth = width * Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.82) * (0.66 + 0.45 * t);
      for (let i = 0; i <= acrossSegments; i++) {
        const across = (i / acrossSegments) * 2 - 1;
        const arch = 0.04 * Math.sin(Math.PI * t) * (1 - Math.abs(across));
        const sweep = 0.08 * Math.sin(t * Math.PI) * t;
        positions.push(across * halfWidth + sweep, t * length, arch - side * thickness);
      }
    }
  }

  for (let j = 0; j < lengthSegments; j++) {
    for (let i = 0; i < acrossSegments; i++) {
      const a = j * rowSize + i;
      const b = a + 1;
      const c = a + rowSize;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
      indices.push(surfaceSize + a, surfaceSize + d, surfaceSize + b);
      indices.push(surfaceSize + a, surfaceSize + c, surfaceSize + d);
    }
  }

  for (let j = 0; j < lengthSegments; j++) {
    const left = j * rowSize;
    const nextLeft = left + rowSize;
    const right = left + acrossSegments;
    const nextRight = nextLeft + acrossSegments;
    indices.push(left, surfaceSize + left, surfaceSize + nextLeft, left, surfaceSize + nextLeft, nextLeft);
    indices.push(right, nextRight, surfaceSize + nextRight, right, surfaceSize + nextRight, surfaceSize + right);
  }

  for (let i = 0; i < acrossSegments; i++) {
    const front = lengthSegments * rowSize + i;
    const nextFront = front + 1;
    const back = surfaceSize + front;
    const nextBack = back + 1;
    indices.push(front, nextFront, nextBack, front, nextBack, back);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createTaperedTube(
  curve: THREE.CatmullRomCurve3,
  startRadius: number,
  endRadius: number,
  segments: number,
  radialSegments = 8
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(segments, false);
  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const point = curve.getPointAt(t);
    const radius = startRadius + (endRadius - startRadius) * t;

    for (let j = 0; j <= radialSegments; j++) {
      const angle = (j / radialSegments) * TAU;
      const normal = frames.normals[i].clone().multiplyScalar(Math.cos(angle));
      const binormal = frames.binormals[i].clone().multiplyScalar(Math.sin(angle));
      const vertex = point.clone().addScaledVector(normal.add(binormal), radius);
      positions.push(vertex.x, vertex.y, vertex.z);
    }
  }

  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * (radialSegments + 1) + j;
      const b = a + radialSegments + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function mergeTubeGeometries(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  let vertexOffset = 0;

  geometries.forEach((geometry) => {
    const position = geometry.getAttribute("position");
    const sourceIndices = geometry.index;
    for (let i = 0; i < position.count; i++) {
      positions.push(position.getX(i), position.getY(i), position.getZ(i));
    }
    if (sourceIndices) {
      for (let i = 0; i < sourceIndices.count; i++) {
        indices.push(sourceIndices.getX(i) + vertexOffset);
      }
    }
    vertexOffset += position.count;
    geometry.dispose();
  });

  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  merged.setIndex(indices);
  merged.computeVertexNormals();
  return merged;
}

function createFlowerCenterGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const core = new THREE.SphereGeometry(0.1, 14, 10);
  core.scale(1, 0.68, 1);
  parts.push(core);

  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * TAU;
    const direction = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const start = direction.clone().multiplyScalar(0.018).setY(0.045);
    const tip = direction.clone().multiplyScalar(0.085).setY(0.14 + (i % 2) * 0.012);
    const curve = new THREE.CatmullRomCurve3([
      start,
      direction.clone().multiplyScalar(0.044).setY(0.095),
      tip,
    ]);
    parts.push(createTaperedTube(curve, 0.006, 0.003, 8, 4));

    const anther = new THREE.SphereGeometry(0.018, 8, 6);
    anther.translate(tip.x, tip.y, tip.z);
    parts.push(anther);
  }

  return mergeTubeGeometries(parts);
}

function createWrapperGeometry(): THREE.BufferGeometry {
  const radialSegments = 72;
  const heightSegments = 32;
  const rowSize = radialSegments + 1;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let j = 0; j <= heightSegments; j++) {
    const t = j / heightSegments;
    for (let i = 0; i <= radialSegments; i++) {
      const angle = (i / radialSegments) * TAU;
      const pleat =
        Math.sin(angle * 9 + t * 1.1) * (0.018 + t * 0.025) +
        Math.sin(angle * 15 - t * 0.7) * (0.007 + t * 0.009);
      const radius = wrapperRadiusAt(t) + pleat;
      const rim = t > 0.94 ? Math.sin(angle * 9) * 0.035 * ((t - 0.94) / 0.06) : 0;
      positions.push(
        Math.cos(angle) * radius,
        THREE.MathUtils.lerp(WRAPPER_BOTTOM, WRAPPER_TOP, t) + rim,
        Math.sin(angle) * radius * WRAPPER_DEPTH + 0.012 * Math.sin(angle * 12 + t * 3)
      );
    }
  }

  for (let j = 0; j < heightSegments; j++) {
    for (let i = 0; i < radialSegments; i++) {
      const a = j * rowSize + i;
      const b = a + 1;
      const c = a + rowSize;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createWrapperFlap(centerAngle: number, angleWidth: number): THREE.BufferGeometry {
  const acrossSegments = 14;
  const heightSegments = 24;
  const rowSize = acrossSegments + 1;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let j = 0; j <= heightSegments; j++) {
    const t = j / heightSegments;
    const halfAngle = angleWidth * (0.48 + 0.52 * t);
    for (let i = 0; i <= acrossSegments; i++) {
      const across = (i / acrossSegments) * 2 - 1;
      const angle = centerAngle + across * halfAngle;
      const pleat = Math.cos(across * Math.PI * 3) * 0.016 * t;
      const radius = wrapperRadiusAt(t) + 0.038 + pleat;
      const y = THREE.MathUtils.lerp(WRAPPER_BOTTOM + 0.025, WRAPPER_TOP - 0.035, t);
      positions.push(
        Math.cos(angle) * radius,
        y + Math.abs(across) * 0.035 * (1 - t),
        Math.sin(angle) * radius * WRAPPER_DEPTH + 0.025
      );
    }
  }

  for (let j = 0; j < heightSegments; j++) {
    for (let i = 0; i < acrossSegments; i++) {
      const a = j * rowSize + i;
      const b = a + 1;
      const c = a + rowSize;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createWrapperRibbonBand(centerY: number, height: number): THREE.BufferGeometry {
  const radialSegments = 72;
  const verticalSegments = 5;
  const rowSize = radialSegments + 1;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let j = 0; j <= verticalSegments; j++) {
    const v = j / verticalSegments;
    const y = centerY + (v - 0.5) * height;
    const t = (y - WRAPPER_BOTTOM) / (WRAPPER_TOP - WRAPPER_BOTTOM);
    for (let i = 0; i <= radialSegments; i++) {
      const angle = (i / radialSegments) * TAU;
      const bandPleat = Math.sin(angle * 12) * 0.012;
      const radius = wrapperRadiusAt(t) + 0.065 + bandPleat;
      positions.push(
        Math.cos(angle) * radius,
        y,
        Math.sin(angle) * radius * WRAPPER_DEPTH + 0.025
      );
    }
  }

  for (let j = 0; j < verticalSegments; j++) {
    for (let i = 0; i < radialSegments; i++) {
      const a = j * rowSize + i;
      const b = a + 1;
      const c = a + rowSize;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  width: number,
  segments: number,
  thickness = 0.014
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const acrossSegments = 6;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const point = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const across = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize();
    if (across.lengthSq() < 0.01) across.set(1, 0, 0);
    const wave = Math.sin(t * TAU * 1.4) * 0.018;

    for (let j = 0; j <= acrossSegments; j++) {
      const u = j / acrossSegments;
      const side = u * 2 - 1;
      const edgeFold = Math.cos(side * Math.PI) * thickness * 0.5;
      const vertex = point.clone().addScaledVector(across, side * width * 0.5);
      vertex.y += Math.abs(side) * 0.075 * Math.max(0, (t - 0.82) / 0.18);
      vertex.z += wave + edgeFold;
      positions.push(vertex.x, vertex.y, vertex.z);
    }
  }

  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < acrossSegments; j++) {
      const a = i * (acrossSegments + 1) + j;
      const b = a + acrossSegments + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createWingGeometry(
  kind: "fore" | "hind",
  side: number,
  baseColor: THREE.Color,
  tipColor: THREE.Color
): THREE.BufferGeometry {
  const spanSegments = 22;
  const chordSegments = 12;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const span = kind === "fore" ? 0.48 : 0.36;

  for (let i = 0; i <= spanSegments; i++) {
    const u = i / spanSegments;
    const swell = Math.pow(Math.sin(Math.PI * u), 0.72);
    const upper = kind === "fore" ? 0.035 + 0.33 * swell + 0.06 * u : 0.01 + 0.17 * swell;
    const lower = kind === "fore" ? -0.035 - 0.11 * swell : -0.035 - 0.17 * swell;

    for (let j = 0; j <= chordSegments; j++) {
      const v = j / chordSegments;
      const x = side * span * u;
      const y = THREE.MathUtils.lerp(lower, upper, v);
      const dome = 0.055 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
      positions.push(x, y, dome + 0.018 * Math.sin(u * Math.PI * 3 + v * 2));
      const wingColor = baseColor.clone().lerp(tipColor, u * 0.34 + v * 0.2);
      colors.push(wingColor.r, wingColor.g, wingColor.b);
    }
  }

  for (let i = 0; i < spanSegments; i++) {
    for (let j = 0; j < chordSegments; j++) {
      const a = i * (chordSegments + 1) + j;
      const b = a + chordSegments + 1;
      if (side > 0) indices.push(a, b, a + 1, b, b + 1, a + 1);
      else indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

interface FlowerDef {
  x: number;
  z: number;
  headY: number;
  size: number;
  tiltX: number;
  tiltZ: number;
  color: number;
}

const FLOWERS: FlowerDef[] = [
  { x: -0.82, z: -0.55, headY: 2.18, size: 0.94, tiltX: 0.1, tiltZ: 0.12, color: FLOWER_COLORS[0] },
  { x: -0.27, z: -0.66, headY: 2.45, size: 1.02, tiltX: -0.07, tiltZ: -0.1, color: FLOWER_COLORS[1] },
  { x: 0.34, z: -0.6, headY: 2.22, size: 1.04, tiltX: 0.11, tiltZ: -0.08, color: FLOWER_COLORS[2] },
  { x: 0.86, z: -0.43, headY: 2.42, size: 0.9, tiltX: -0.08, tiltZ: 0.13, color: FLOWER_COLORS[3] },
  { x: 0.08, z: -0.36, headY: 2.62, size: 0.82, tiltX: 0.04, tiltZ: 0.03, color: FLOWER_COLORS[4] },
  { x: -1.02, z: -0.08, headY: 1.72, size: 0.82, tiltX: -0.09, tiltZ: 0.12, color: FLOWER_COLORS[5] },
  { x: -0.48, z: -0.16, headY: 1.94, size: 0.88, tiltX: 0.12, tiltZ: -0.06, color: FLOWER_COLORS[2] },
  { x: 0.43, z: -0.12, headY: 1.88, size: 0.86, tiltX: -0.1, tiltZ: 0.08, color: FLOWER_COLORS[0] },
  { x: 0.98, z: -0.08, headY: 1.72, size: 0.78, tiltX: 0.08, tiltZ: -0.11, color: FLOWER_COLORS[1] },
  { x: -0.72, z: 0.36, headY: 1.28, size: 0.7, tiltX: 0.13, tiltZ: -0.08, color: FLOWER_COLORS[3] },
  { x: 0.02, z: 0.46, headY: 1.42, size: 0.76, tiltX: -0.12, tiltZ: 0.05, color: FLOWER_COLORS[4] },
  { x: 0.74, z: 0.34, headY: 1.26, size: 0.68, tiltX: 0.1, tiltZ: 0.08, color: FLOWER_COLORS[5] },
  { x: -1.18, z: -0.42, headY: 1.96, size: 0.74, tiltX: 0.06, tiltZ: -0.14, color: FLOWER_COLORS[2] },
  { x: 1.2, z: -0.32, headY: 2.04, size: 0.76, tiltX: -0.12, tiltZ: 0.1, color: FLOWER_COLORS[4] },
  { x: -0.72, z: -0.79, headY: 2.7, size: 0.7, tiltX: -0.04, tiltZ: 0.09, color: FLOWER_COLORS[5] },
  { x: 0.65, z: -0.84, headY: 2.68, size: 0.72, tiltX: 0.08, tiltZ: -0.12, color: FLOWER_COLORS[1] },
];

export function buildBouquetModel(compact: boolean, variant: BouquetVariant = "white"): BouquetModel {
  const random = mulberry32(20261221);
  const scene = new THREE.Group();
  const bouquetRoot = new THREE.Group();
  bouquetRoot.position.y = -0.28;
  scene.add(bouquetRoot);
  bouquetRoot.updateMatrixWorld(true);
  const lights = new THREE.Group();
  const animatables: AnimTarget[] = [];
  const addAnim = (
    obj: THREE.Object3D,
    fromPos: THREE.Vector3,
    toPos: THREE.Vector3,
    fromScale: number,
    toScale: number,
    fromRot: THREE.Euler,
    toRot: THREE.Euler,
    stage: number,
    delay: number,
    instance?: { mesh: THREE.InstancedMesh; index: number }
  ) => animatables.push({ obj, fromPos, toPos, fromScale, toScale, fromRot, toRot, stage, delay, instance });

  const petalMaterial = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.43,
    metalness: 0.02,
    clearcoat: 0.28,
    clearcoatRoughness: 0.38,
    sheen: 0.35,
    sheenColor: new THREE.Color(0xfff6e8),
    side: THREE.DoubleSide,
  });
  const leafMaterials = [
    new THREE.MeshStandardMaterial({ color: 0x2d713d, roughness: 0.72 }),
    new THREE.MeshStandardMaterial({ color: 0x397d42, roughness: 0.68 }),
    new THREE.MeshStandardMaterial({ color: 0x477f42, roughness: 0.7 }),
  ];
  const veinMaterial = new THREE.MeshStandardMaterial({ color: 0x8aac63, roughness: 0.76 });
  const stemMaterials = [
    new THREE.MeshStandardMaterial({ color: 0x3d814a, roughness: 0.76 }),
    new THREE.MeshStandardMaterial({ color: 0x4b8e52, roughness: 0.72 }),
  ];
  const wrapperMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xf8bbd9,
    roughness: 0.64,
    metalness: 0.03,
    clearcoat: 0.12,
    side: THREE.DoubleSide,
  });
  const flapMaterials = [
    new THREE.MeshPhysicalMaterial({ color: 0xf4c2c2, roughness: 0.66, side: THREE.DoubleSide }),
    new THREE.MeshPhysicalMaterial({ color: 0xa8d8ea, roughness: 0.62, side: THREE.DoubleSide }),
    new THREE.MeshPhysicalMaterial({ color: 0xf8bbd9, roughness: 0.67, side: THREE.DoubleSide }),
  ];
  const innerWrapperMaterial = new THREE.MeshStandardMaterial({
    color: 0xbde3f8,
    roughness: 0.76,
    side: THREE.DoubleSide,
  });
  const ribbonMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xf4c2c2,
    roughness: 0.22,
    metalness: 0.16,
    clearcoat: 0.9,
    clearcoatRoughness: 0.18,
    sheen: 1,
    sheenColor: new THREE.Color(0xa8d8ea),
    side: THREE.DoubleSide,
  });
  const butterflyWingMaterial = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.3,
    metalness: 0.04,
    clearcoat: 0.52,
    sheen: 0.85,
    side: THREE.DoubleSide,
  });
  const wingVeinMaterial = new THREE.MeshStandardMaterial({ color: 0xa3e5ff, roughness: 0.38 });
  const butterflyBodyMaterial = new THREE.MeshPhysicalMaterial({ color: 0x17395a, roughness: 0.34, clearcoat: 0.58 });

  const petalsPerFlower = variant === "pink-blue" ? 12 : 6;
  const petalsPerRing = petalsPerFlower / 2;
  const outerPetalInstances = new THREE.InstancedMesh(
    createShellGeometry(1, 0.5, 0.05, 0.164, new THREE.Color(0xffffff), new THREE.Color(0xffffff)),
    petalMaterial,
    FLOWERS.length * petalsPerRing
  );
  const innerPetalInstances = new THREE.InstancedMesh(
    createShellGeometry(1, 0.5, 0.05, 0.127, new THREE.Color(0xffffff), new THREE.Color(0xffffff)),
    petalMaterial,
    FLOWERS.length * petalsPerRing
  );
  outerPetalInstances.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  innerPetalInstances.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  outerPetalInstances.castShadow = false;
  outerPetalInstances.receiveShadow = false;
  innerPetalInstances.castShadow = false;
  innerPetalInstances.receiveShadow = false;
  outerPetalInstances.frustumCulled = false;
  innerPetalInstances.frustumCulled = false;
  bouquetRoot.add(outerPetalInstances, innerPetalInstances);

  const flowerCenterInstances =
    variant === "pink-blue"
      ? new THREE.InstancedMesh(
        createFlowerCenterGeometry(),
        new THREE.MeshStandardMaterial({ color: 0xf0c56f, roughness: 0.5 }),
        FLOWERS.length
      )
      : null;
  if (flowerCenterInstances) {
    flowerCenterInstances.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    flowerCenterInstances.castShadow = false;
    flowerCenterInstances.receiveShadow = false;
    bouquetRoot.add(flowerCenterInstances);
  }

  let outerInstanceIndex = 0;
  let innerInstanceIndex = 0;
  FLOWERS.forEach((flower, flowerIndex) => {
    const head = new THREE.Group();
    head.position.set(flower.x, flower.headY, flower.z);
    head.rotation.set(flower.tiltX + 0.52, (flowerIndex % 2 ? 1 : -1) * 0.1, flower.tiltZ);
    bouquetRoot.add(head);
    head.updateMatrixWorld(true);

    const flowerColor = new THREE.Color(
      variant === "white" ? flower.color : PINK_BLUE_FLOWER_COLORS[flowerIndex % PINK_BLUE_FLOWER_COLORS.length]
    );
    const tipColor = new THREE.Color(
      variant === "white"
        ? flowerIndex % 3 === 0
          ? 0xfff0dc
          : 0xf0f8ff
        : PINK_BLUE_TIP_COLORS[flowerIndex % PINK_BLUE_TIP_COLORS.length]
    );

    if (flowerCenterInstances) {
      const center = new THREE.Object3D();
      center.position.copy(head.position);
      center.rotation.copy(head.rotation);
      const centerIndex = flowerIndex;
      flowerCenterInstances.setColorAt(
        centerIndex,
        new THREE.Color(flowerIndex % 2 === 0 ? 0xf5cf82 : 0xeab36d)
      );
      addAnim(
        center,
        center.position.clone(),
        center.position.clone(),
        0.001,
        flower.size,
        center.rotation.clone(),
        center.rotation.clone(),
        2,
        0.045 + flowerIndex * 0.012,
        { mesh: flowerCenterInstances, index: centerIndex }
      );
    }

    for (let petalIndex = 0; petalIndex < petalsPerFlower; petalIndex++) {
      const isOuter = petalIndex % 2 === 0;
      const angle = (petalIndex / petalsPerFlower) * TAU + (flowerIndex % 4) * 0.13;
      const openAngle =
        (variant === "pink-blue" ? (isOuter ? 1.26 : 1.06) : isOuter ? 0.98 : 0.68) +
        (random() - 0.5) * 0.12;
      const petalGroup = new THREE.Group();
      petalGroup.position.set(
        Math.sin(angle) * flower.size * 0.13,
        isOuter ? 0 : flower.size * 0.035,
        Math.cos(angle) * flower.size * 0.13
      );
      const petalAxis = new THREE.Vector3(Math.cos(angle), 0, -Math.sin(angle));
      const petalYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle);
      const petalJitter = (random() - 0.5) * 0.08;
      petalGroup.quaternion
        .setFromAxisAngle(petalAxis, openAngle)
        .multiply(petalYaw);
      petalGroup.rotateY(petalJitter);

      const petalTint = flowerColor.clone().lerp(
        new THREE.Color(
          variant === "white"
            ? FLOWER_COLORS[(flowerIndex + petalIndex) % FLOWER_COLORS.length]
            : PINK_BLUE_FLOWER_COLORS[(flowerIndex + petalIndex) % PINK_BLUE_FLOWER_COLORS.length]
        ),
        isOuter ? 0.12 : 0.22
      );
      petalTint.lerp(tipColor, 0.12);
      const instanceMesh = isOuter ? outerPetalInstances : innerPetalInstances;
      const instanceIndex = isOuter ? outerInstanceIndex++ : innerInstanceIndex++;
      instanceMesh.setColorAt(instanceIndex, petalTint);
      const petalProxy = new THREE.Object3D();
      petalProxy.position.copy(petalGroup.position);
      petalProxy.quaternion.copy(petalGroup.quaternion);
      head.add(petalProxy);

      const finalRotation = new THREE.Euler().setFromQuaternion(petalProxy.quaternion);
      const closedRotation = finalRotation.clone();
      const closedAngle =
        (variant === "pink-blue" ? (isOuter ? 0.58 : 0.42) : isOuter ? 0.62 : 0.46) + random() * 0.08;
      const closedYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle);
      const closedJitter = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), petalJitter);
      closedRotation.setFromQuaternion(
        new THREE.Quaternion().setFromAxisAngle(petalAxis, closedAngle).multiply(closedYaw).multiply(closedJitter)
      );
      addAnim(
        petalProxy,
        petalProxy.position.clone(),
        petalProxy.position.clone(),
        0.001,
        flower.size *
        (variant === "pink-blue" ? (isOuter ? 0.78 : 0.72) : isOuter ? 0.64 : 0.59) *
        (isOuter ? 1 : 0.84),
        closedRotation,
        finalRotation,
        2,
        flowerIndex * 0.012 + petalIndex * 0.006,
        { mesh: instanceMesh, index: instanceIndex }
      );
    }

    const stemBase = new THREE.Vector3(
      flower.x * 0.1 + (random() - 0.5) * 0.08,
      -1.22,
      flower.z * 0.07 + 0.08
    );
    const stemTip = new THREE.Vector3(flower.x, flower.headY - 0.12, flower.z);
    const stemControlA = new THREE.Vector3(
      THREE.MathUtils.lerp(stemBase.x, stemTip.x, 0.36) + (random() - 0.5) * 0.16,
      -0.48 + flowerIndex % 3 * 0.08,
      THREE.MathUtils.lerp(stemBase.z, stemTip.z, 0.36)
    );
    const stemControlB = new THREE.Vector3(
      THREE.MathUtils.lerp(stemBase.x, stemTip.x, 0.72) + (random() - 0.5) * 0.12,
      THREE.MathUtils.lerp(stemBase.y, stemTip.y, 0.72),
      THREE.MathUtils.lerp(stemBase.z, stemTip.z, 0.72)
    );
    const worldStemCurve = new THREE.CatmullRomCurve3([stemBase, stemControlA, stemControlB, stemTip]);
    const localStemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      stemControlA.clone().sub(stemBase),
      stemControlB.clone().sub(stemBase),
      stemTip.clone().sub(stemBase),
    ]);
    const stem = new THREE.Mesh(
      createTaperedTube(localStemCurve, 0.026 * flower.size, 0.018 * flower.size, compact ? 24 : 32, 8),
      stemMaterials[flowerIndex % stemMaterials.length]
    );
    stem.position.copy(stemBase);
    stem.castShadow = true;
    stem.receiveShadow = true;
    bouquetRoot.add(stem);
    addAnim(
      stem,
      stemBase.clone(),
      stemBase.clone(),
      0.001,
      1,
      new THREE.Euler(),
      new THREE.Euler(),
      0,
      flowerIndex * 0.009
    );

    const leafCount = flowerIndex % 3 === 0 || flowerIndex === 7 || flowerIndex === 10 ? 2 : 1;
    for (let leafIndex = 0; leafIndex < leafCount; leafIndex++) {
      const attachT = leafCount === 1 ? 0.56 : leafIndex === 0 ? 0.38 : 0.67;
      const attach = worldStemCurve.getPointAt(attachT);
      const side = (flowerIndex + leafIndex) % 2 === 0 ? -1 : 1;
      const leafLength = flower.size * (leafIndex === 0 ? 1.05 : 0.86);
      const leafGroup = new THREE.Group();
      leafGroup.position.copy(attach);

      const blade = new THREE.Mesh(
        createBladeGeometry(leafLength, flower.size * 0.17, flower.size * 0.015),
        leafMaterials[(flowerIndex + leafIndex) % leafMaterials.length]
      );
      blade.castShadow = false;
      blade.receiveShadow = false;
      leafGroup.add(blade);

      const midribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.03, 0.035),
        new THREE.Vector3(0.018, leafLength * 0.42, 0.045),
        new THREE.Vector3(0.045, leafLength * 0.77, 0.033),
        new THREE.Vector3(0.08, leafLength * 0.94, 0.012),
      ]);
      const midrib = new THREE.Mesh(
        createTaperedTube(midribCurve, 0.008, 0.0025, 14, 5),
        veinMaterial
      );
      leafGroup.add(midrib);

      const leafVeins: THREE.BufferGeometry[] = [];
      for (const veinSide of [-1, 1]) {
        for (const veinT of [0.48, 0.7]) {
          const startX = 0.015 + veinT * 0.05;
          const startY = leafLength * veinT;
          const endX = startX + veinSide * flower.size * 0.065;
          leafVeins.push(
            createTaperedTube(
              new THREE.CatmullRomCurve3([
                new THREE.Vector3(startX, startY, 0.032),
                new THREE.Vector3(startX + veinSide * 0.035, startY + leafLength * 0.045, 0.025),
                new THREE.Vector3(endX, startY + leafLength * 0.1, 0.006),
              ]),
              0.0024,
              0.0007,
              6,
              4
            )
          );
        }
      }
      leafGroup.add(new THREE.Mesh(mergeTubeGeometries(leafVeins), veinMaterial));

      bouquetRoot.add(leafGroup);
      const finalRotation = new THREE.Euler(-0.26, side * 0.18, -side * (0.56 + random() * 0.28));
      const foldedRotation = new THREE.Euler(-0.08, side * 0.08, -side * 0.08);
      addAnim(
        leafGroup,
        attach.clone(),
        attach.clone(),
        0.06,
        1,
        foldedRotation,
        finalRotation,
        1,
        0.025 + flowerIndex * 0.008 + leafIndex * 0.035
      );
    }
  });
  outerPetalInstances.count = outerInstanceIndex;
  innerPetalInstances.count = innerInstanceIndex;
  outerPetalInstances.instanceMatrix.needsUpdate = true;
  innerPetalInstances.instanceMatrix.needsUpdate = true;
  if (flowerCenterInstances) {
    flowerCenterInstances.count = FLOWERS.length;
    flowerCenterInstances.instanceMatrix.needsUpdate = true;
    if (flowerCenterInstances.instanceColor) flowerCenterInstances.instanceColor.needsUpdate = true;
  }

  const wrapper = new THREE.Mesh(createWrapperGeometry(), wrapperMaterial);
  wrapper.castShadow = true;
  wrapper.receiveShadow = true;
  bouquetRoot.add(wrapper);

  const wrapperFlaps = [0.83, Math.PI / 2, 2.31].map((angle, index) => {
    const flap = new THREE.Mesh(createWrapperFlap(angle, 0.42), flapMaterials[index]);
    flap.castShadow = true;
    flap.receiveShadow = true;
    bouquetRoot.add(flap);
    return flap;
  });

  const innerWrapper = new THREE.Mesh(createWrapperGeometry(), innerWrapperMaterial);
  innerWrapper.scale.set(0.974, 0.995, 0.974);
  innerWrapper.castShadow = true;
  innerWrapper.receiveShadow = true;
  bouquetRoot.add(innerWrapper);

  [wrapper, innerWrapper, ...wrapperFlaps].forEach((panel, index) => {
    const finalPosition = panel.position.clone();
    const finalRotation = panel.rotation.clone();
    panel.position.set(0, -1.72, -0.08);
    panel.rotation.set(0, 0, 0);
    panel.scale.multiplyScalar(0.01);
    addAnim(
      panel,
      panel.position.clone(),
      finalPosition,
      0.01,
      1,
      new THREE.Euler(),
      finalRotation,
      3,
      index * 0.018
    );
  });

  const bow = new THREE.Group();
  const bowFront = new THREE.Group();
  bowFront.position.z = -0.1;
  bow.add(bowFront);
  const tieBand = new THREE.Mesh(createWrapperRibbonBand(-0.72, 0.15), ribbonMaterial);
  tieBand.castShadow = true;
  tieBand.receiveShadow = true;
  bow.add(tieBand);
  addAnim(
    tieBand,
    new THREE.Vector3(0, -1.32, 0),
    new THREE.Vector3(),
    0.01,
    1,
    new THREE.Euler(),
    new THREE.Euler(),
    4,
    0.015
  );

  const knotGeometry = new THREE.SphereGeometry(0.105, 24, 16);
  knotGeometry.scale(1.18, 0.82, 0.7);
  const knot = new THREE.Mesh(knotGeometry, ribbonMaterial);
  knot.position.set(0, -0.71, 0.49);
  knot.castShadow = true;
  bowFront.add(knot);

  const loopCurves = [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.07, -0.66, 0.44),
      new THREE.Vector3(-0.28, -0.51, 0.51),
      new THREE.Vector3(-0.47, -0.58, 0.49),
      new THREE.Vector3(-0.43, -0.74, 0.49),
      new THREE.Vector3(-0.2, -0.76, 0.46),
      new THREE.Vector3(-0.07, -0.66, 0.44),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.07, -0.66, 0.44),
      new THREE.Vector3(0.28, -0.51, 0.51),
      new THREE.Vector3(0.47, -0.58, 0.49),
      new THREE.Vector3(0.43, -0.74, 0.49),
      new THREE.Vector3(0.2, -0.76, 0.46),
      new THREE.Vector3(0.07, -0.66, 0.44),
    ]),
  ];

  loopCurves.forEach((curve, index) => {
    const loop = new THREE.Mesh(createRibbonGeometry(curve, 0.105, compact ? 36 : 52, 0.018), ribbonMaterial);
    loop.castShadow = true;
    loop.receiveShadow = true;
    bowFront.add(loop);
    const finalPosition = loop.position.clone();
    addAnim(
      loop,
      new THREE.Vector3(index === 0 ? -0.08 : 0.08, -1.32, 0.12),
      finalPosition,
      0.01,
      1,
      new THREE.Euler(0, 0, 0),
      new THREE.Euler(0, 0, index === 0 ? -0.12 : 0.12),
      4,
      0.035 + index * 0.012
    );
  });

  const tailCurves = [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.035, -0.73, 0.48),
      new THREE.Vector3(-0.13, -0.92, 0.47),
      new THREE.Vector3(-0.2, -1.12, 0.4),
      new THREE.Vector3(-0.26, -1.28, 0.31),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.035, -0.73, 0.48),
      new THREE.Vector3(0.13, -0.9, 0.49),
      new THREE.Vector3(0.23, -1.1, 0.4),
      new THREE.Vector3(0.18, -1.27, 0.31),
    ]),
  ];

  tailCurves.forEach((curve, index) => {
    const tail = new THREE.Mesh(createRibbonGeometry(curve, 0.16, compact ? 42 : 60, 0.018), ribbonMaterial);
    tail.castShadow = true;
    tail.receiveShadow = true;
    bowFront.add(tail);
    const finalPosition = tail.position.clone();
    addAnim(
      tail,
      new THREE.Vector3(index === 0 ? -0.08 : 0.08, -1.32, 0.12),
      finalPosition,
      0.01,
      1,
      new THREE.Euler(),
      new THREE.Euler(0, 0, index === 0 ? -0.06 : 0.06),
      4,
      0.065 + index * 0.016
    );
  });

  bouquetRoot.add(bow);
  const knotFinalPosition = knot.position.clone();
  knot.position.set(0, -1.32, 0.12);
  knot.scale.setScalar(0.01);
  addAnim(
    knot,
    knot.position.clone(),
    knotFinalPosition,
    0.01,
    1,
    new THREE.Euler(),
    new THREE.Euler(),
    4,
    0.025
  );

  const butterfly = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.28, 5, 10), butterflyBodyMaterial);
  body.castShadow = true;
  butterfly.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), butterflyBodyMaterial);
  head.position.y = 0.2;
  butterfly.add(head);

  for (const side of [-1, 1]) {
    const antennaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, 0.22, 0),
      new THREE.Vector3(side * 0.09, 0.31, 0.015),
      new THREE.Vector3(side * 0.16, 0.39, 0.025),
    ]);
    butterfly.add(new THREE.Mesh(createTaperedTube(antennaCurve, 0.008, 0.002, 12, 5), butterflyBodyMaterial));

    for (const kind of ["fore", "hind"] as const) {
      const color = new THREE.Color(kind === "fore" ? 0x247ddd : 0x20bde0);
      const tip = new THREE.Color(kind === "fore" ? 0x87d9ff : 0x9af5ed);
      const wingAssembly = new THREE.Group();
      wingAssembly.userData = { isWing: true, side, kind };
      const wing = new THREE.Mesh(createWingGeometry(kind, side, color, tip), butterflyWingMaterial);
      wing.position.set(-0.04, kind === "fore" ? 0.035 : -0.045, 0.025);
      wing.castShadow = true;
      wing.receiveShadow = true;
      wingAssembly.add(wing);

      const span = kind === "fore" ? 0.48 : 0.36;
      const veinPoints = [
        new THREE.Vector3(-0.035, kind === "fore" ? 0.035 : -0.045, 0.045),
        new THREE.Vector3(side * span * 0.46, kind === "fore" ? 0.17 : 0.02, 0.065),
        new THREE.Vector3(side * span * 0.82, kind === "fore" ? 0.26 : -0.12, 0.045),
      ];
      const vein = new THREE.Mesh(
        createTaperedTube(new THREE.CatmullRomCurve3(veinPoints), 0.006, 0.0015, 14, 4),
        wingVeinMaterial
      );
      wingAssembly.add(vein);
      butterfly.add(wingAssembly);
    }
  }

  const butterflyFinalPosition = new THREE.Vector3(compact ? 0.98 : 1.1, 2.02, 0.72);
  butterfly.position.set(2.5, 1.5, -2.2);
  butterfly.scale.setScalar(0.01);
  butterfly.userData.finalPos = butterflyFinalPosition.clone();
  scene.add(butterfly);
  addAnim(
    butterfly,
    butterfly.position.clone(),
    butterflyFinalPosition,
    0.01,
    compact ? 0.78 : 0.72,
    new THREE.Euler(),
    new THREE.Euler(0, 0, -0.12),
    5,
    0.08
  );

  const ambient = new THREE.HemisphereLight(0xdcecff, 0x172b27, 1.15);
  lights.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xfff8ef, 2.15);
  keyLight.position.set(-3.5, 6, 5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(compact ? 512 : 1024, compact ? 512 : 1024);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 18;
  keyLight.shadow.camera.left = -4;
  keyLight.shadow.camera.right = 4;
  keyLight.shadow.camera.top = 5;
  keyLight.shadow.camera.bottom = -4;
  keyLight.shadow.bias = -0.00018;
  keyLight.shadow.normalBias = 0.025;
  lights.add(keyLight);

  const coolFill = new THREE.DirectionalLight(0x8abfff, 0.9);
  coolFill.position.set(4, 2, 3);
  lights.add(coolFill);

  const rimLight = new THREE.DirectionalLight(0x55caff, 1.15);
  rimLight.position.set(0, 3.5, -4);
  lights.add(rimLight);

  scene.add(lights);

  return {
    scene,
    lights,
    animatables,
    wrapper,
    bow,
    butterfly,
    flowerCount: FLOWERS.length,
    petalInstances: [outerPetalInstances, innerPetalInstances],
  };
}
