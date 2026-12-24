"use client";

import { useEffect, useRef, useState } from "react";
import type { BouquetVariant } from "@/lib/bouquetModel";
import OpeningBouquet from "./OpeningBouquet";

export default function BouquetPreview() {
  const progressRef = useRef(1);
  const textProgressRef = useRef(1);
  const cameraRef = useRef(0);
  const [compact, setCompact] = useState(false);
  const [variant, setVariant] = useState<BouquetVariant>("white");

  useEffect(() => {
    const updateCompact = () =>
      setCompact(window.innerWidth < 720 || window.matchMedia("(pointer: coarse)").matches);
    updateCompact();
    window.addEventListener("resize", updateCompact);
    return () => window.removeEventListener("resize", updateCompact);
  }, []);

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-black">
      <OpeningBouquet
        progressRef={progressRef}
        textProgressRef={textProgressRef}
        cameraRef={cameraRef}
        compact={compact}
        variant={variant}
        onVariantChange={setVariant}
      />
    </main>
  );
}
