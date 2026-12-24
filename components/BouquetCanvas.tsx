"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { buildBouquetModel, type BouquetModel, type BouquetVariant } from "@/lib/bouquetModel";
import { clamp } from "@/lib/animationEngine";
import { STAGES } from "@/lib/bouquetModel";

export interface BouquetCanvasProps {
  progressRef: { current: number };
  textProgressRef: { current: number };
  cameraRef: { current: number };
  compact: boolean;
  variant: BouquetVariant;
  butterflyHitRef?: { current: HTMLButtonElement | null };
}

const ease = (t: number) => 1 - Math.pow(1 - clamp(t), 3);

export default function BouquetCanvas({
  progressRef,
  textProgressRef,
  cameraRef,
  compact,
  variant,
  butterflyHitRef,
}: BouquetCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;

    const maxDpr = Math.min(window.devicePixelRatio || 1, compact ? 1.6 : 1.4);
    const minDpr = 1;
    let dpr = maxDpr;
    renderer.setPixelRatio(dpr);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    const target = new THREE.Vector3(0, 0.25, 0);

    const model: BouquetModel = buildBouquetModel(compact, variant);
    scene.add(model.scene);
    scene.add(model.lights);

    const animatables = model.animatables;
    const completedAnimatables = new WeakSet<THREE.Object3D>();
    let completedCount = 0;
    const dirtyPetalInstances = new Set<THREE.InstancedMesh>();
    const markInstanceDirty = (mesh: THREE.InstancedMesh) => dirtyPetalInstances.add(mesh);
    const butterflyTarget = new THREE.Vector3(0, 0.35, 6);
    const butterflyWorldPos = new THREE.Vector3();

    // Initial state: all animatables at fromPos, fromScale, fromRot
    animatables.forEach((a) => {
      a.obj.position.copy(a.fromPos);
      a.obj.scale.setScalar(a.fromScale);
      a.obj.rotation.copy(a.fromRot);
      if (a.instance) {
        a.obj.updateMatrixWorld(true);
        a.instance.mesh.setMatrixAt(a.instance.index, a.obj.matrixWorld);
        markInstanceDirty(a.instance.mesh);
      }
    });
    dirtyPetalInstances.forEach((mesh) => {
      mesh.instanceMatrix.needsUpdate = true;
    });
    dirtyPetalInstances.clear();

    // Butterfly wing references
    const wingMeshes: THREE.Object3D[] = [];
    model.butterfly.traverse((child) => {
      if (child instanceof THREE.Group && (child.userData as { isWing?: boolean }).isWing) {
        wingMeshes.push(child);
      }
    });

    let w = 1;
    let h = 1;
    let lastTime = 0;
    let butterflyTime = 0;
    let sampleFrames = 0;
    let sampleDuration = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    const observeVisibility = () => {
      if (document.visibilityState === "hidden") {
        cancelAnimationFrame(raf);
        raf = 0;
        lastTime = 0;
      } else if (raf === 0) {
        raf = requestAnimationFrame(loop);
      }
    };
    document.addEventListener("visibilitychange", observeVisibility);

    const loop = (time: number) => {
      raf = 0;
      if (document.visibilityState === "hidden") return;

      const frameTime = lastTime ? time - lastTime : 0;
      const dt = Math.min(40, frameTime);
      lastTime = time;
      butterflyTime += dt * 0.001;
      sampleFrames++;
      sampleDuration += frameTime;

      const p = clamp(progressRef.current);
      const cam = clamp(cameraRef.current);

      // Animate all scene objects based on formation progress
      animatables.forEach((a) => {
        if (completedAnimatables.has(a.obj)) return;
        const info = STAGES[a.stage];
        const t = clamp((p - info.start - a.delay) / info.span);
        const e = ease(t);

        a.obj.position.lerpVectors(a.fromPos, a.toPos, e);
        a.obj.scale.setScalar(a.fromScale + (a.toScale - a.fromScale) * e);
        a.obj.rotation.set(
          a.fromRot.x + (a.toRot.x - a.fromRot.x) * e,
          a.fromRot.y + (a.toRot.y - a.fromRot.y) * e,
          a.fromRot.z + (a.toRot.z - a.fromRot.z) * e
        );
        if (a.instance) {
          a.obj.updateMatrixWorld(true);
          a.instance.mesh.setMatrixAt(a.instance.index, a.obj.matrixWorld);
          markInstanceDirty(a.instance.mesh);
        }
        if (t >= 1 && !completedAnimatables.has(a.obj)) {
          completedAnimatables.add(a.obj);
          completedCount++;
        }
      });
      dirtyPetalInstances.forEach((mesh) => {
        mesh.instanceMatrix.needsUpdate = true;
      });
      dirtyPetalInstances.clear();

      if (sampleFrames >= 45) {
        const averageFrameMs = sampleDuration / sampleFrames;
        if (averageFrameMs > 32 && dpr > minDpr) {
          dpr = Math.max(minDpr, dpr - 0.1);
        } else if (averageFrameMs < 18 && dpr < maxDpr) {
          dpr = Math.min(maxDpr, dpr + 0.05);
        }
        if (dpr !== renderer.getPixelRatio()) {
          renderer.setPixelRatio(dpr);
          resize();
        }
        sampleFrames = 0;
        sampleDuration = 0;
      }

      // Butterfly: time-based flight + wing flap
      const butterflyStage = STAGES[5];
      const bt = clamp((p - butterflyStage.start) / butterflyStage.span);
      const be = ease(bt);

      if (be > 0.02) {
        const flap = Math.sin(butterflyTime * 11) * 0.74;
        const bx =
          model.butterfly.userData.finalPos.x +
          Math.sin(butterflyTime * 0.45) * (compact ? 0.18 : 0.35) * be;
        const by =
          model.butterfly.userData.finalPos.y +
          Math.cos(butterflyTime * 0.32) * 0.25 * be;
        const bz =
          model.butterfly.userData.finalPos.z +
          Math.cos(butterflyTime * 0.38) * 0.3 * be;

        model.butterfly.position.set(bx, by, bz);
        model.butterfly.lookAt(butterflyTarget);

        wingMeshes.forEach((wing) => {
          const { side, kind } = wing.userData as { side: number; kind: "fore" | "hind" };
          const phase = kind === "fore" ? 0 : Math.PI * 0.22;
          wing.rotation.y = side * (flap + Math.sin(butterflyTime * 11 + phase) * 0.08);
          wing.rotation.z = side * 0.035 + Math.cos(butterflyTime * 6 + phase) * 0.025;
        });

        model.butterfly.visible = true;
      } else {
        model.butterfly.visible = false;
        wingMeshes.forEach((wing) => {
          wing.rotation.y = 0;
          wing.rotation.z = 0;
        });
      }

      // Subtle cinematic camera movement
      const dist = (compact ? 14.2 : 9.7) + cam * 0.65;
      const az = Math.sin(time * 0.00014) * 0.04 + cam * 0.02;
      const el = 0.055 + Math.sin(time * 0.00018) * 0.012 + cam * 0.03;
      camera.position.set(
        target.x + Math.sin(az) * Math.cos(el) * dist,
        target.y + Math.sin(el) * dist,
        target.z + Math.cos(az) * Math.cos(el) * dist
      );
      camera.lookAt(target);

      if (completedCount < animatables.length || (be > 0.02 && sampleFrames % 6 === 0)) {
        renderer.shadowMap.needsUpdate = true;
      }
      renderer.render(scene, camera);

      const hit = butterflyHitRef?.current;
      if (hit) {
        const ready = be >= 1 && clamp(textProgressRef.current) >= 1 && cam < 0.01;
        if (ready) {
          model.butterfly.getWorldPosition(butterflyWorldPos).project(camera);
          const x = (butterflyWorldPos.x * 0.5 + 0.5) * w;
          const y = (-butterflyWorldPos.y * 0.5 + 0.5) * h;
          hit.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
          hit.style.pointerEvents = "auto";
        } else {
          hit.style.pointerEvents = "none";
        }
      }

      raf = requestAnimationFrame(loop);
    };
    if (document.visibilityState !== "hidden") {
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", observeVisibility);
      model.scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      model.lights.traverse((obj) => {
        if (obj instanceof THREE.Light) obj.dispose();
      });
      renderer.dispose();
    };
  }, [compact, progressRef, textProgressRef, cameraRef, variant, butterflyHitRef]);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full origin-center" data-stage="bouquet" aria-hidden />;
}
