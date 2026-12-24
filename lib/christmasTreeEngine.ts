import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { MutableRefObject } from "react";
import { TREE_BASE, TREE_HEIGHT, TREE_OFFSET, treeCamera } from "./christmasTreeProjection";

type Resources = {
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  textures: THREE.Texture[];
};

type Options = {
  progressRef: MutableRefObject<number>;
  compact: boolean;
};

function random(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function makeLights(
  tree: THREE.Group,
  lowQuality: boolean,
  resources: Resources,
) {
  const bulbGeometry = new THREE.SphereGeometry(0.055, 9, 7);
  const bulbMaterial = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    emissive: "#62604a",
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.15,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  });
  const count = lowQuality ? 105 : 164;
  const bulbs = new THREE.InstancedMesh(bulbGeometry, bulbMaterial, count);
  const dummy = new THREE.Object3D();
  const colors = ["#f1c779", "#c96d63", "#a9d8e1", "#d9c4a0", "#b4c98c"].map(
    (color) => new THREE.Color(color),
  );
  const baseColors: THREE.Color[] = [];

  for (let i = 0; i < count; i += 1) {
    const progress = (i + 0.5) / count;
    const y = TREE_OFFSET + progress * (TREE_HEIGHT - 0.28);
    const radius = TREE_BASE * (1 - progress) ** 0.9 * 0.86;
    const angle = progress * Math.PI * 17.5 + random(i + 9) * 0.25;
    dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    dummy.scale.setScalar(0.72 + random(i + 77) * 0.55);
    dummy.updateMatrix();
    bulbs.setMatrixAt(i, dummy.matrix);
    const baseColor = colors[Math.floor(random(i + 11) * colors.length)];
    bulbs.setColorAt(i, baseColor);
    baseColors.push(baseColor.clone());
  }
  bulbs.instanceMatrix.needsUpdate = true;
  if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true;
  bulbs.userData.baseColors = baseColors;
  tree.add(bulbs);
  resources.geometries.push(bulbGeometry);
  resources.materials.push(bulbMaterial);
  return bulbs;
}

function makeOrnaments(tree: THREE.Group, lowQuality: boolean, resources: Resources) {
  const geometry = new THREE.SphereGeometry(0.09, 14, 11);
  const materials = [
    new THREE.MeshStandardMaterial({
      color: "#d6b16b",
      metalness: 0.82,
      roughness: 0.2,
      emissive: "#6d4920",
      emissiveIntensity: 0.32,
    }),
    new THREE.MeshStandardMaterial({
      color: "#a84d4d",
      metalness: 0.56,
      roughness: 0.24,
      emissive: "#421b26",
      emissiveIntensity: 0.24,
    }),
    new THREE.MeshStandardMaterial({
      color: "#b9d1c2",
      metalness: 0.66,
      roughness: 0.2,
      emissive: "#506b66",
      emissiveIntensity: 0.25,
    }),
  ];
  const counts = lowQuality ? [12, 9, 7] : [18, 14, 10];
  const dummies = materials.map(() => new THREE.Object3D());

  counts.forEach((count, groupIndex) => {
    const mesh = new THREE.InstancedMesh(geometry, materials[groupIndex], count);
    const dummy = dummies[groupIndex];
    for (let i = 0; i < count; i += 1) {
      const progress = (i + 0.55 + groupIndex * 0.21) / (count + 1);
      const y = TREE_OFFSET + progress * (TREE_HEIGHT - 0.46);
      const crownRadius = TREE_BASE * (1 - progress) ** 0.9;
      const radius = crownRadius * (0.66 + random(i + groupIndex * 31) * 0.2);
      const angle = (i / count) * Math.PI * 2 + groupIndex * 1.55;
      dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      dummy.scale.setScalar(0.7 + random(i + 52) * 0.45);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    tree.add(mesh);
  });
  resources.geometries.push(geometry);
  resources.materials.push(...materials);
}

function makeTree(lowQuality: boolean, resources: Resources) {
  const tree = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({
    color: "#493c2d",
    roughness: 0.94,
    metalness: 0.02,
  });
  const trunkGeometry = new THREE.CylinderGeometry(0.14, 0.27, TREE_HEIGHT * 0.9, 9);
  const trunk = new THREE.Mesh(trunkGeometry, wood);
  trunk.position.y = TREE_OFFSET + TREE_HEIGHT * 0.43;
  tree.add(trunk);
  resources.geometries.push(trunkGeometry);
  resources.materials.push(wood);

  const branchGeometry = new THREE.CylinderGeometry(0.007, 0.058, 1, 5, 1, false);
  const branchMaterial = new THREE.MeshStandardMaterial({
    color: "#315741",
    roughness: 0.82,
    metalness: 0.02,
  });
  const branchCount = 130;
  const branches = new THREE.InstancedMesh(branchGeometry, branchMaterial, branchCount);
  const branchDummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  let branchIndex = 0;

  for (let tier = 0; tier < 11; tier += 1) {
    const progress = (tier + 0.35) / 11;
    const baseY = TREE_OFFSET + progress * TREE_HEIGHT * 0.9;
    const maxLength = TREE_BASE * (1 - progress) ** 0.8;
    const armCount = tier < 2 ? 10 : 12;

    for (let arm = 0; arm < armCount; arm += 1) {
      if (branchIndex >= branchCount) break;
      const angle = ((arm + (tier % 2) * 0.48) / armCount) * Math.PI * 2;
      const length = maxLength * (0.81 + random(tier * 47 + arm) * 0.17);
      const droop = length * (0.22 + random(arm + tier * 113) * 0.12);
      const start = new THREE.Vector3(0, baseY, 0);
      const end = new THREE.Vector3(
        Math.cos(angle) * length,
        baseY - droop,
        Math.sin(angle) * length,
      );
      const direction = end.clone().sub(start);
      branchDummy.position.copy(start).add(end).multiplyScalar(0.5);
      branchDummy.quaternion.setFromUnitVectors(up, direction.clone().normalize());
      branchDummy.scale.set(1, direction.length(), 1);
      branchDummy.updateMatrix();
      branches.setMatrixAt(branchIndex, branchDummy.matrix);
      branchIndex += 1;
    }
  }
  tree.add(branches);
  resources.geometries.push(branchGeometry);
  resources.materials.push(branchMaterial);

  const needleGeometry = new THREE.ConeGeometry(0.034, 0.42, 5, 1);
  needleGeometry.translate(0, 0.18, 0);
  const needleCount = lowQuality ? 4100 : 7600;
  const revealUniform = { value: 0 };
  const needleMaterials = ["#214d37", "#2f6847", "#3a7450", "#4b8055", "#608c5d"].map((color) => {
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.76,
      metalness: 0.01,
      flatShading: true,
      transparent: true,
      depthWrite: false,
    });
    material.userData.revealUniform = revealUniform;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTreeReveal = revealUniform;
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nattribute float aDelay;\nvarying float vTreeReveal;\nuniform float uTreeReveal;",
        )
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvTreeReveal = smoothstep(aDelay, aDelay + 0.2, uTreeReveal);",
        );
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vTreeReveal;")
        .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.a *= vTreeReveal;");
    };
    material.customProgramCacheKey = () => "tree-foliage-reveal-v1";
    return material;
  });
  const needlesPerMaterial = Math.ceil(needleCount / needleMaterials.length);
  const needleDelays = needleMaterials.map(() => new Float32Array(needlesPerMaterial));
  const needleGeometries = needleMaterials.map((_, index) => {
    const geometry = needleGeometry.clone();
    geometry.setAttribute(
      "aDelay",
      new THREE.InstancedBufferAttribute(needleDelays[index], 1),
    );
    resources.geometries.push(geometry);
    return geometry;
  });
  const needleMeshes = needleMaterials.map(
    (material, index) => new THREE.InstancedMesh(needleGeometries[index], material, needlesPerMaterial),
  );
  const needleDummy = new THREE.Object3D();
  let needleIndex = 0;
  const branchTiers = 13;
  const armsPerTier = 12;
  const samplesPerArm = lowQuality ? 5 : 10;

  for (let tier = 0; tier < branchTiers; tier += 1) {
    const progress = (tier + 0.32) / branchTiers;
    const baseY = TREE_OFFSET + progress * TREE_HEIGHT * 0.95;
    const maxLength = TREE_BASE * (1 - progress) ** 0.83;
    for (let arm = 0; arm < armsPerTier; arm += 1) {
      const angle = ((arm + (tier % 2) * 0.46) / armsPerTier) * Math.PI * 2;
      const length = maxLength * (0.84 + random(tier * 53 + arm) * 0.15);
      const droop = length * 0.3;
      for (let sample = 0; sample < samplesPerArm; sample += 1) {
        const t = (sample + random(needleIndex + 7) * 0.8) / samplesPerArm;
        const radial = 0.075 + length * t;
        const y = baseY - droop * t;
        const x = Math.cos(angle) * radial;
        const z = Math.sin(angle) * radial;
        const sprays = sample < 2 ? 7 : 4;
        for (let spray = 0; spray < sprays; spray += 1) {
          if (needleIndex >= needleCount) break;
          const wrap = random(needleIndex + 181);
          const tangent = angle + (wrap - 0.5) * 1.2;
          const rise = (random(needleIndex + 321) - 0.46) * 1.25;
          const reach = 0.2 + random(needleIndex + 17) * 0.28;
          const start = new THREE.Vector3(
            x + Math.cos(tangent) * reach * 0.22,
            y + (random(needleIndex + 88) - 0.5) * 0.13,
            z + Math.sin(tangent) * reach * 0.22,
          );
          const direction = new THREE.Vector3(
            Math.cos(tangent) * reach,
            rise * reach - 0.02,
            Math.sin(tangent) * reach,
          ).normalize();
          needleDummy.position.copy(start);
          needleDummy.quaternion.setFromUnitVectors(up, direction);
          needleDummy.scale.set(
            0.73 + random(needleIndex + 25) * 0.52,
            0.72 + random(needleIndex + 623) * 0.65,
            0.8 + random(needleIndex + 961) * 0.5,
          );
          needleDummy.updateMatrix();
          const materialIndex = Math.floor(random(needleIndex + 13) * needleMeshes.length);
          const mesh = needleMeshes[materialIndex];
          const localIndex = Math.floor(needleIndex / needleMeshes.length);
          if (localIndex < mesh.count) {
            mesh.setMatrixAt(localIndex, needleDummy.matrix);
            needleDelays[materialIndex][localIndex] = THREE.MathUtils.clamp(
              ((start.y - TREE_OFFSET) / TREE_HEIGHT) * 0.82 + random(needleIndex + 301) * 0.05,
              0,
              0.96,
            );
          }
          needleIndex += 1;
        }
      }
    }
  }
  needleMeshes.forEach((mesh) => {
    mesh.instanceMatrix.needsUpdate = true;
    (mesh.geometry.attributes.aDelay as THREE.InstancedBufferAttribute).needsUpdate = true;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    tree.add(mesh);
  });
  resources.geometries.push(needleGeometry);
  resources.materials.push(...needleMaterials);

  makeLights(tree, lowQuality, resources);
  makeOrnaments(tree, lowQuality, resources);
  return tree;
}

function makeStar(resources: Resources) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? 0.39 : 0.17;
    const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.045,
    bevelThickness: 0.04,
  });
  const material = new THREE.MeshStandardMaterial({
    color: "#f7e0a9",
    emissive: "#e5aa50",
    emissiveIntensity: 1.55,
    metalness: 0.72,
    roughness: 0.2,
  });
  const star = new THREE.Mesh(geometry, material);
  star.position.set(0, TREE_OFFSET + TREE_HEIGHT + 0.45, 0);
  star.scale.setScalar(0.001);
  resources.geometries.push(geometry);
  resources.materials.push(material);
  return star;
}

function colorGeometry(geometry: THREE.BufferGeometry, color: THREE.Color) {
  const colors = new Float32Array(geometry.attributes.position.count * 3);
  for (let i = 0; i < geometry.attributes.position.count; i += 1) {
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geometry;
}

function makeGifts(scene: THREE.Scene, resources: Resources) {
  const arrangements = [
    { angle: -66, radius: 3.7, w: 0.48, h: 0.34, d: 0.42, color: "#9e4145", turn: -0.24 },
    { angle: -55, radius: 3.45, w: 0.38, h: 0.55, d: 0.36, color: "#b18a4d", turn: 0.2 },
    { angle: -44, radius: 3.8, w: 0.56, h: 0.32, d: 0.44, color: "#315741", turn: -0.08 },
    { angle: -33, radius: 3.48, w: 0.42, h: 0.46, d: 0.38, color: "#eee5d3", turn: 0.12 },
    { angle: -22, radius: 3.78, w: 0.58, h: 0.34, d: 0.48, color: "#9b343b", turn: -0.18 },
    { angle: -11, radius: 3.46, w: 0.36, h: 0.48, d: 0.34, color: "#536c4b", turn: 0.24 },
    { angle: 0, radius: 3.76, w: 0.5, h: 0.3, d: 0.44, color: "#aa3f43", turn: -0.12 },
    { angle: 11, radius: 3.48, w: 0.4, h: 0.58, d: 0.38, color: "#c29a59", turn: 0.16 },
    { angle: 22, radius: 3.8, w: 0.56, h: 0.34, d: 0.46, color: "#3d6348", turn: -0.2 },
    { angle: 33, radius: 3.46, w: 0.38, h: 0.46, d: 0.36, color: "#f0e7d4", turn: 0.1 },
    { angle: 44, radius: 3.78, w: 0.52, h: 0.32, d: 0.46, color: "#a83b40", turn: -0.14 },
    { angle: 55, radius: 3.45, w: 0.38, h: 0.52, d: 0.36, color: "#4b6848", turn: 0.22 },
    { angle: 66, radius: 3.72, w: 0.48, h: 0.34, d: 0.42, color: "#b58a4d", turn: -0.2 },
  ].map(({ angle, radius, ...design }) => ({
    ...design,
    x:
      Math.sin(THREE.MathUtils.degToRad(angle - 20)) *
      radius *
      (window.innerWidth < 650 ? 0.56 : 1),
    z:
      Math.cos(THREE.MathUtils.degToRad(angle - 20)) * radius +
      (window.innerWidth < 650 ? 0.5 : 0),
  }));
  if (arrangements.length !== 13) {
    throw new Error(`Expected thirteen gifts, received ${arrangements.length}.`);
  }
  const designs = arrangements.map((design) => ({
    ...design,
    angle: design.turn,
  }));
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const shadowContext = shadowCanvas.getContext("2d");
  if (!shadowContext) throw new Error("Could not create the gift shadow texture.");
  const gradient = shadowContext.createRadialGradient(64, 64, 8, 64, 64, 64);
  gradient.addColorStop(0, "rgba(0, 0, 0, 0.58)");
  gradient.addColorStop(0.55, "rgba(0, 0, 0, 0.27)");
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
  shadowContext.fillStyle = gradient;
  shadowContext.fillRect(0, 0, 128, 128);
  const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
  shadowTexture.colorSpace = THREE.SRGBColorSpace;
  resources.textures.push(shadowTexture);

  const wrapCanvas = document.createElement("canvas");
  wrapCanvas.width = 256;
  wrapCanvas.height = 256;
  const wrapContext = wrapCanvas.getContext("2d");
  if (!wrapContext) throw new Error("Could not create the wrapping pattern.");
  wrapContext.fillStyle = "#ffffff";
  wrapContext.fillRect(0, 0, 256, 256);
  wrapContext.globalAlpha = 0.22;
  wrapContext.strokeStyle = "#d4c39f";
  wrapContext.lineWidth = 2;
  for (let offset = -256; offset < 512; offset += 28) {
    wrapContext.beginPath();
    wrapContext.moveTo(offset, 0);
    wrapContext.lineTo(offset + 256, 256);
    wrapContext.stroke();
  }
  wrapContext.globalAlpha = 0.3;
  wrapContext.fillStyle = "#c8b58c";
  for (let y = 18; y < 256; y += 52) {
    for (let x = 20 + (Math.floor(y / 52) % 2) * 18; x < 256; x += 52) {
      wrapContext.beginPath();
      wrapContext.arc(x, y, 2.1, 0, Math.PI * 2);
      wrapContext.fill();
    }
  }
  const wrapTexture = new THREE.CanvasTexture(wrapCanvas);
  wrapTexture.colorSpace = THREE.SRGBColorSpace;
  resources.textures.push(wrapTexture);

  const boxMaterial = new THREE.MeshStandardMaterial({
    map: wrapTexture,
    vertexColors: true,
    roughness: 0.56,
    metalness: 0.12,
  });
  const detailMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.48,
    roughness: 0.31,
    emissive: "#34251b",
    emissiveIntensity: 0.1,
  });
  const shadowMaterial = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  resources.materials.push(boxMaterial, detailMaterial, shadowMaterial);

  const gifts: THREE.Group[] = [];
  for (const [index, design] of designs.entries()) {
    const group = new THREE.Group();
    const boxGeometry = colorGeometry(
      new THREE.BoxGeometry(design.w, design.h, design.d, 2, 2, 2),
      new THREE.Color(design.color),
    );
    const box = new THREE.Mesh(boxGeometry, boxMaterial);
    const detailParts: THREE.BufferGeometry[] = [];
    const addDetail = (
      geometry: THREE.BufferGeometry,
      color: string,
      position: THREE.Vector3,
      rotation: THREE.Euler,
      scale = new THREE.Vector3(1, 1, 1),
    ) => {
      const transform = new THREE.Object3D();
      transform.position.copy(position);
      transform.rotation.copy(rotation);
      transform.scale.copy(scale);
      transform.updateMatrix();
      geometry.applyMatrix4(transform.matrix);
      detailParts.push(colorGeometry(geometry, new THREE.Color(color)));
    };
    const ribbonWidth = Math.min(design.w, design.d) * 0.13;
    const ribbonColor = index % 2 === 0 ? "#ead4a6" : "#b84d49";
    const bowColor = index % 2 === 0 ? "#f0d7a2" : "#c65c52";
    addDetail(
      new THREE.BoxGeometry(ribbonWidth, design.h * 1.025, design.d * 1.012),
      ribbonColor,
      new THREE.Vector3(),
      new THREE.Euler(),
    );
    addDetail(
      new THREE.BoxGeometry(design.w * 1.012, design.h * 1.025, ribbonWidth),
      ribbonColor,
      new THREE.Vector3(),
      new THREE.Euler(),
    );
    for (const side of [-1, 1]) {
      addDetail(
        new THREE.TorusGeometry(0.105, 0.023, 8, 20, Math.PI * 1.82),
        bowColor,
        new THREE.Vector3(side * 0.075, design.h / 2 + 0.045, 0),
        new THREE.Euler(0.15 * side, 0, side * 0.34),
        new THREE.Vector3(0.8, 0.72, 0.62),
      );
    }
    addDetail(
      new THREE.SphereGeometry(0.046, 10, 8),
      bowColor,
      new THREE.Vector3(0, design.h / 2 + 0.052, 0),
      new THREE.Euler(),
    );
    for (const side of [-1, 1]) {
      addDetail(
        new THREE.BoxGeometry(0.055, 0.16, 0.025),
        bowColor,
        new THREE.Vector3(side * 0.055, design.h / 2 - 0.035, side * 0.07),
        new THREE.Euler(0, 0, side * 0.3),
      );
    }
    const detailGeometry = mergeGeometries(detailParts, false);
    if (!detailGeometry) throw new Error("Could not combine gift ribbons and bows.");
    detailParts.forEach((geometry) => geometry.dispose());
    group.add(box, new THREE.Mesh(detailGeometry, detailMaterial));
    const floorY = TREE_OFFSET - 1.04;
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(design.w * 1.9, design.d * 1.9),
      shadowMaterial,
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -design.h / 2 - 0.01;
    group.add(shadow);
    group.position.set(
      design.x,
      floorY + design.h * 0.5 + 0.016,
      design.z,
    );
    group.rotation.y = design.angle;
    group.scale.setScalar(0.001);
    group.userData.index = index;
    group.userData.height = design.h;
    scene.add(group);
    gifts.push(group);
    resources.geometries.push(boxGeometry, detailGeometry, shadow.geometry);
  }
  return gifts;
}

export function createChristmasTree(canvas: HTMLCanvasElement, { progressRef, compact }: Options) {
  const resources: Resources = { geometries: [], materials: [], textures: [] };
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch {
    return () => {};
  }
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);

  scene.add(new THREE.HemisphereLight("#b8d7dc", "#1a241d", 1.1));
  const moonlight = new THREE.DirectionalLight("#a9cad2", 2.3);
  moonlight.position.set(-4, 8, 6);
  scene.add(moonlight);
  const warmLight = new THREE.PointLight("#edc77d", 38, 10, 2);
  warmLight.position.set(0, 4.2, 1.4);
  scene.add(warmLight);
  const coolFill = new THREE.PointLight("#69b6cf", 22, 12, 2);
  coolFill.position.set(4, 0.5, 4);
  scene.add(coolFill);

  const tree = makeTree(compact, resources);
  tree.scale.setScalar(0.001);
  tree.position.y = -0.8;
  scene.add(tree);
  const star = makeStar(resources);
  star.position.y -= 0.8;
  scene.add(star);
  const starLight = new THREE.PointLight("#ffc66b", 0, 5, 2);
  starLight.position.copy(star.position);
  scene.add(starLight);
  const giftLight = new THREE.PointLight("#e6bc7e", 9, 9, 2);
  giftLight.position.set(0, -0.75, 4.2);
  scene.add(giftLight);
  const gifts = makeGifts(scene, resources);

  const pulseColor = new THREE.Color();
  const baseColors = tree.children.find(
    (child) => child instanceof THREE.InstancedMesh && child.userData.baseColors,
  ) as THREE.InstancedMesh | undefined;
  const lightColors = baseColors?.userData.baseColors as THREE.Color[] | undefined;

  const resize = () => {
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    const { camY, camZ, targetY } = treeCamera(width, height);
    const pixelRatio = Math.min(window.devicePixelRatio || 1, width < 650 ? 1.2 : 1.65);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.set(0, camY, camZ);
    camera.lookAt(0, targetY, 0);
    camera.updateProjectionMatrix();
  };

  const clock = new THREE.Clock();
  let elapsed = 0;
  let frameId = 0;
  let pulseFrame = 0;
  let disposed = false;

  const render = () => {
    if (disposed) return;
    frameId = window.requestAnimationFrame(render);
    if (document.visibilityState === "hidden") return;
    const frameDelta = clock.getDelta();
    elapsed += Math.min(frameDelta, 0.04);
    const t = THREE.MathUtils.clamp(progressRef.current, 0, 1) * 8.3;

    const treeGrow = THREE.MathUtils.smoothstep(t, 0.1, 2.6);
    const foliageReveal = THREE.MathUtils.smoothstep(t, 1.2, 6.3);
    const lightReveal = THREE.MathUtils.smoothstep(t, 2.5, 5.2);
    const starReveal = THREE.MathUtils.smoothstep(t, 6.25, 7.25);
    tree.scale.setScalar(Math.max(0.001, treeGrow));
    tree.rotation.y = elapsed * 0.055 + Math.sin(elapsed * 0.13) * 0.035;

    if (baseColors?.material instanceof THREE.Material && "opacity" in baseColors.material) {
      baseColors.material.opacity = lightReveal;
    }
    for (const child of tree.children) {
      if (child instanceof THREE.InstancedMesh && child.userData.baseColors) continue;
      if (child instanceof THREE.InstancedMesh && child.material instanceof THREE.Material) {
        const reveal = child.material.userData.revealUniform as { value: number } | undefined;
        if (reveal) reveal.value = foliageReveal;
      }
    }
    if (baseColors && lightColors && baseColors.instanceColor && pulseFrame++ % 2 === 0) {
      for (let i = 0; i < lightColors.length; i += 1) {
        const pulse = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(elapsed * 3.2 + i * 1.71));
        pulseColor.copy(lightColors[i]).multiplyScalar(pulse);
        baseColors.setColorAt(i, pulseColor);
      }
      baseColors.instanceColor.needsUpdate = true;
    }

    star.scale.setScalar(0.001 + starReveal * (0.92 + 0.06 * Math.sin(elapsed * 2.8)));
    star.quaternion.copy(camera.quaternion);
    star.rotateZ(Math.sin(elapsed * 0.37) * 0.06);
    starLight.intensity = starReveal * (7.5 + Math.sin(elapsed * 2.4) * 1.2);
    const giftT = 7.1 + Math.max(0, t - 7.1) * 2.3;
    gifts.forEach((gift) => {
      const delay = Number(gift.userData.index) * 0.13;
      const progress = THREE.MathUtils.smoothstep(giftT - delay, 7.1, 8.3);
      gift.scale.setScalar(Math.max(0.001, progress * Number(gift.userData.index === 0 ? 1 : 0.84)));
      gift.position.y = TREE_OFFSET - 1.04 + Number(gift.userData.height) * 0.5 + 0.016;
    });

    renderer.render(scene, camera);
  };

  resize();
  window.addEventListener("resize", resize);
  render();

  return () => {
    disposed = true;
    window.cancelAnimationFrame(frameId);
    window.removeEventListener("resize", resize);
    resources.geometries.forEach((geometry) => geometry.dispose());
    resources.materials.forEach((material) => material.dispose());
    resources.textures.forEach((texture) => texture.dispose());
    renderer.dispose();
  };
}
