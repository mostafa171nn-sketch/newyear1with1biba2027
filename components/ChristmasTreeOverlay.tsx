"use client";

import { memo, useEffect, useRef, type MutableRefObject } from "react";
import { createChristmasTree } from "@/lib/christmasTreeEngine";

type Props = { progressRef: MutableRefObject<number>; compact: boolean };

function ChristmasTreeOverlay({ progressRef, compact }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    return createChristmasTree(canvas, { progressRef, compact });
  }, [progressRef, compact]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full translate-y-6"
      data-stage="christmas-tree"
      aria-hidden="true"
    />
  );
}

export default memo(ChristmasTreeOverlay);
