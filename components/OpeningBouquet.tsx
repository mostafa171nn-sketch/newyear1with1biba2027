"use client";

import { useRef, type MutableRefObject } from "react";
import dynamic from "next/dynamic";
import type { BouquetVariant } from "@/lib/bouquetModel";
import ForYouText from "./ForYouText";

const BouquetCanvas = dynamic(() => import("./BouquetCanvas"), { ssr: false });

type Props = {
  progressRef: MutableRefObject<number>;
  textProgressRef: MutableRefObject<number>;
  cameraRef: MutableRefObject<number>;
  compact: boolean;
  variant: BouquetVariant;
  onVariantChange: (variant: BouquetVariant) => void;
  onButterflyClick?: () => void;
};

export default function OpeningBouquet({
  progressRef,
  textProgressRef,
  cameraRef,
  compact,
  variant,
  onVariantChange,
  onButterflyClick,
}: Props) {
  const butterflyHitRef = useRef<HTMLButtonElement>(null);

  return (
    <div className="absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_50%_39%,#1a3448_0%,#0b1a29_43%,#050a12_100%)]">
      <BouquetCanvas
        progressRef={progressRef}
        textProgressRef={textProgressRef}
        cameraRef={cameraRef}
        compact={compact}
        variant={variant}
        butterflyHitRef={butterflyHitRef}
      />
      <ForYouText progressRef={textProgressRef} compact={compact} />
      {onButterflyClick && (
        <button
          ref={butterflyHitRef}
          type="button"
          aria-label="Continue to the next scene"
          onClick={onButterflyClick}
          style={{ pointerEvents: "none" }}
          className={`butterfly-hit absolute left-0 top-0 z-30 rounded-full bg-transparent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300/60 ${
            compact ? "h-20 w-20" : "h-24 w-24"
          }`}
        />
      )}
      <div
        role="group"
        aria-label="Choose bouquet"
        className="absolute left-4 top-4 z-30 flex gap-1 rounded-full border border-white/15 bg-slate-950/45 p-1 backdrop-blur-md"
      >
        {([
          ["white", "White"],
          ["pink-blue", "Pink & blue"],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={variant === value}
            onClick={() => onVariantChange(value)}
            className={`rounded-full px-3 py-1.5 text-xs transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              variant === value ? "bg-white text-slate-900" : "text-white/75 hover:text-white"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
