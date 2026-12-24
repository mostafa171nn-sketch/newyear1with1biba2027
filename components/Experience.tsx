"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { clamp } from "@/lib/animationEngine";
import { OPENING_PALETTE } from "@/lib/colorPalette";
import type { BouquetVariant } from "@/lib/bouquetModel";
import { unlockBackgroundAudio } from "./BackgroundAudio";
import GiftButton from "./GiftButton";
import ParticleSystem from "./ParticleSystem";
import BirthdayMessage from "./BirthdayMessage";
import ReplayButton from "./ReplayButton";

const OpeningBouquet = dynamic(() => import("./OpeningBouquet"), { ssr: false });
const CinematicTransition = dynamic(() => import("./CinematicTransition"), { ssr: false });
const AsciiPortrait = dynamic(() => import("./AsciiPortrait"), { ssr: false });
const AsciiGarden = dynamic(() => import("./AsciiGarden"), { ssr: false });
const ChristmasTreeOverlay = dynamic(() => import("./ChristmasTreeOverlay"), { ssr: false });
const GiftFireworks = dynamic(() => import("./GiftFireworks"), { ssr: false });

type Phase =
  | "OPENING"
  | "BOUQUET_FORMATION"
  | "FOR_YOU_TEXT"
  | "CAMERA_PULLBACK"
  | "PORTRAIT_FORMATION"
  | "GIFT_READY"
  | "GIFT_OPENING"
  | "GARDEN_GROWING"
  | "FINAL_SCENE";

const ORDER: Phase[] = [
  "OPENING",
  "BOUQUET_FORMATION",
  "FOR_YOU_TEXT",
  "CAMERA_PULLBACK",
  "PORTRAIT_FORMATION",
  "GIFT_READY",
  "GIFT_OPENING",
  "GARDEN_GROWING",
  "FINAL_SCENE",
];

  const DURATION: Record<Phase, number> = {
  OPENING: 0,
  BOUQUET_FORMATION: 8000,
  FOR_YOU_TEXT: 2200,
  CAMERA_PULLBACK: 4000,
  PORTRAIT_FORMATION: 3400,
  GIFT_READY: Infinity,
  GIFT_OPENING: 900,
  GARDEN_GROWING: 7200,
  FINAL_SCENE: Infinity,
};

const NEXT: Partial<Record<Phase, Phase>> = {
  OPENING: "BOUQUET_FORMATION",
  BOUQUET_FORMATION: "FOR_YOU_TEXT",
  CAMERA_PULLBACK: "PORTRAIT_FORMATION",
  PORTRAIT_FORMATION: "GIFT_READY",
  GIFT_OPENING: "GARDEN_GROWING",
  GARDEN_GROWING: "FINAL_SCENE",
};

export default function Experience() {
const [phase, setPhase] = useState<Phase>("OPENING");
  const [runId, setRunId] = useState(0);
  const [compact, setCompact] = useState(false);
  const [bouquetVariant, setBouquetVariant] = useState<BouquetVariant>("white");
  const [giftFireworksRun, setGiftFireworksRun] = useState(0);

  const idx = ORDER.indexOf(phase);
  const phaseRef = useRef<Phase>("OPENING");
  const startRef = useRef(0);
  const bouquetRef = useRef(0);
  const textRef = useRef(0);
  const cameraRef = useRef(0);
  const portraitRef = useRef(0);
  const gardenRef = useRef(0);
  const giftFireworksPlayedRef = useRef(false);
  const butterflyNavRef = useRef(false);


  useEffect(() => {
    const check = () => setCompact(window.innerWidth < 720 || window.matchMedia("(pointer: coarse)").matches);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const enter = useCallback((next: Phase) => {
    phaseRef.current = next;
    startRef.current = performance.now();
    if (next === "BOUQUET_FORMATION") {
      bouquetRef.current = 0;
      textRef.current = 0;
      cameraRef.current = 0;
    }
    if (next === "FOR_YOU_TEXT") {
      bouquetRef.current = 1;
      textRef.current = 0;
      cameraRef.current = 0;
    }
    if (next === "CAMERA_PULLBACK") {
      bouquetRef.current = 1;
      textRef.current = 1;
      cameraRef.current = 0;
    }
    if (next === "PORTRAIT_FORMATION") {
      portraitRef.current = 0;
      cameraRef.current = 0;
    }
    if (next === "GIFT_READY") {
      portraitRef.current = 1;
      cameraRef.current = 1;
      if (!giftFireworksPlayedRef.current) {
        giftFireworksPlayedRef.current = true;
        setGiftFireworksRun((n) => n + 1);
      }
    }
    if (next === "GIFT_OPENING") {
      gardenRef.current = 0;
    }
    if (next === "GARDEN_GROWING") {
      gardenRef.current = 0;
    }
    if (next === "FINAL_SCENE") {
      gardenRef.current = 1;
    }
    setPhase(next);
  }, []);

  useEffect(() => {
    let raf = 0;
    startRef.current = performance.now();
    const tick = (now: number) => {
      const current = phaseRef.current;
      const duration = DURATION[current];
      const elapsed = now - startRef.current;
      const p = duration === 0 ? 1 : clamp(elapsed / duration);

      if (current === "BOUQUET_FORMATION") bouquetRef.current = p;
      else if (current === "FOR_YOU_TEXT") {
        bouquetRef.current = 1;
        textRef.current = p;
      } else if (current === "CAMERA_PULLBACK") {
        bouquetRef.current = 1;
        textRef.current = 1;
        cameraRef.current = p;
      } else if (current === "PORTRAIT_FORMATION") {
        portraitRef.current = p;
        cameraRef.current = p;
      } else if (current === "GIFT_READY") {
        portraitRef.current = 1;
        cameraRef.current = 1;
      } else if (current === "GIFT_OPENING") {
        portraitRef.current = 1;
        cameraRef.current = 1;
        gardenRef.current = 0;
      } else if (current === "GARDEN_GROWING") {
        gardenRef.current = p;
      } else if (current === "FINAL_SCENE") {
        gardenRef.current = 1;
      }

      const next = NEXT[current];
      if (next && p >= 1) {
        enter(next);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [enter, runId]);

  useEffect(() => {
    let cancelled = false;
    const schedule = (fn: () => void, delay: number) => {
      const id = window.setTimeout(() => {
        if (cancelled) return;
        if ("requestIdleCallback" in window) {
          (window as Window & { requestIdleCallback: (cb: () => void) => number }).requestIdleCallback(fn);
        } else {
          fn();
        }
      }, delay);
      return () => window.clearTimeout(id);
    };
    const cancels: (() => void)[] = [];
    if (phase === "BOUQUET_FORMATION" || phase === "FOR_YOU_TEXT") {
      cancels.push(schedule(() => void import("./AsciiPortrait"), 3500));
      cancels.push(schedule(() => void import("./CinematicTransition"), 4000));
    }
    if (phase === "CAMERA_PULLBACK" || phase === "PORTRAIT_FORMATION" || phase === "GIFT_READY") {
      cancels.push(schedule(() => void import("./AsciiGarden"), 2500));
      cancels.push(schedule(() => void import("./ChristmasTreeOverlay"), 3000));
      cancels.push(schedule(() => void import("./GiftFireworks"), 3500));
    }
    return () => {
      cancelled = true;
      cancels.forEach((cancel) => cancel());
    };
  }, [phase]);

  const onButterflyClick = useCallback(() => {
    unlockBackgroundAudio();
    if (butterflyNavRef.current) return;
    if (phaseRef.current !== "FOR_YOU_TEXT") return;
    if (textRef.current < 1) return;
    butterflyNavRef.current = true;
    enter("CAMERA_PULLBACK");
  }, [enter]);

  const openGift = () => {
    if (phaseRef.current !== "GIFT_READY") return;
    enter("GIFT_OPENING");
  };

  const replay = () => {
    butterflyNavRef.current = false;
    giftFireworksPlayedRef.current = false;
    setGiftFireworksRun(0);
    setRunId((n) => n + 1);
    enter("OPENING");
  };

  const showBouquet = idx >= 1 && idx <= 3;
  const showPortrait = idx >= 4 && idx <= 6;
  const showGarden = idx >= 6;


  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-black" data-phase={phase}>

      <ParticleSystem colors={OPENING_PALETTE} compact={compact} opacity={showBouquet ? 0.08 : 0.18} />

      <AnimatePresence>
        {showBouquet && (
          <motion.div
            key={`bouquet-${runId}`}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: phase === "CAMERA_PULLBACK" ? 1 : 1 }}
            exit={{ opacity: 0 }}
          >
            <OpeningBouquet
              progressRef={bouquetRef}
              textProgressRef={textRef}
              cameraRef={cameraRef}
              compact={compact}
              variant={bouquetVariant}
              onVariantChange={setBouquetVariant}
              onButterflyClick={onButterflyClick}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {phase === "CAMERA_PULLBACK" && (
        <CinematicTransition key={`transition-${runId}`} progressRef={cameraRef} compact={compact} />
      )}

      {showPortrait && (
        <motion.div
          className="absolute inset-0 z-20 flex flex-col items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: phase === "GIFT_OPENING" ? 0 : 1 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          style={{ pointerEvents: phase === "GIFT_OPENING" ? "none" : "auto" }}
        >
          <div className={`relative ${compact ? "h-[48dvh] w-[92vw]" : "h-[58dvh] w-[78vw] max-w-4xl"}`}>
            <AsciiPortrait
              key={`portrait-${runId}`}
              progressRef={portraitRef}
              cameraRef={cameraRef}
              compact={compact}
            />
          </div>
          <div className={compact ? "mt-1" : "mt-3"}>
            <GiftButton onOpen={openGift} opening={phase === "GIFT_OPENING"} />
          </div>
        </motion.div>
      )}

      {giftFireworksRun > 0 && phase === "GIFT_READY" && (
        <GiftFireworks key={`gift-fireworks-${giftFireworksRun}`} compact={compact} />
      )}

      {showGarden && (
        <motion.div
          className="absolute inset-0 z-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          <AsciiGarden key={`garden-${runId}`} progressRef={gardenRef} compact={compact} />
          <ChristmasTreeOverlay progressRef={gardenRef} compact={compact} />
        </motion.div>
      )}

      <AnimatePresence>
        {phase === "FINAL_SCENE" && <BirthdayMessage key={`message-${runId}`} />}
      </AnimatePresence>
      {phase === "FINAL_SCENE" && <ReplayButton key={`replay-${runId}`} onClick={replay} />}

      <div className="soft-vignette pointer-events-none absolute inset-0 z-10" />
    </div>
  );
}
