"use client";

import { useState } from "react";
import { motion } from "framer-motion";

type Props = { onOpen: () => void; opening?: boolean };

const SPARKS = Array.from({ length: 12 }, (_, i) => ({
  x: Math.cos((i / 12) * Math.PI * 2) * 60,
  y: Math.sin((i / 12) * Math.PI * 2) * 45,
  delay: (i % 5) * 0.08,
}));

export default function GiftButton({ onOpen, opening = false }: Props) {
  const [hover, setHover] = useState(false);

  return (
    <div className="relative flex flex-col items-center">
      <motion.button
        type="button"
        aria-label="Open your gift"
        onClick={onOpen}
        disabled={opening}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        className="relative outline-none"
        style={{ perspective: 700 }}
        animate={{ y: [0, -7, 0], rotateX: hover ? -8 : 0, rotateY: hover ? 10 : 0, scale: hover ? 1.06 : 1 }}
        transition={{ y: { duration: 3.2, repeat: Infinity, ease: "easeInOut" }, default: { duration: 0.35 } }}
      >
        <div
          className="relative h-[86px] w-[104px] rounded-md"
            style={{
              background: "linear-gradient(145deg,#c91212 0%,#8a0a0a 55%,#4d0707 100%)",
              boxShadow: hover
                ? "0 0 40px rgba(160,40,40,.55), inset 0 0 22px rgba(212,175,55,.25)"
                : "0 0 24px rgba(120,60,60,.35), inset 0 0 14px rgba(212,175,55,.18)",
              border: "1px solid rgba(212,175,55,.55)",
            }}
        >
          <div className="absolute inset-y-0 left-1/2 w-[18px] -translate-x-1/2" style={{ background: "linear-gradient(to bottom,#0b6b2e,#064a20)", boxShadow: "0 0 12px rgba(212,175,55,.65)" }} />
          <motion.div
            className="absolute left-0 right-0 top-[30px] h-[13px]"
            style={{ background: "linear-gradient(to right,#0b6b2e,#d4af37,#064a20)", boxShadow: "0 0 10px rgba(212,175,55,.6)" }}
            animate={hover ? { scaleX: [1, 1.08, 1] } : { scaleX: 1 }}
            transition={{ duration: 1.1, repeat: hover ? Infinity : 0 }}
          />
          <div className="absolute left-1/2 top-[-18px] h-[26px] w-[64px] -translate-x-1/2">
            <div className="absolute left-1/2 top-0 h-[26px] w-[28px] -translate-x-[90%] rotate-[-22deg] rounded-[60%_40%_55%_45%] border-2 border-[#c91212]/90 bg-[#c91212]/20 shadow-[0_0_16px_rgba(201,18,18,.45)]" />
            <div className="absolute left-1/2 top-0 h-[26px] w-[28px] translate-x-[-10%] rotate-[22deg] rounded-[40%_60%_45%_55%] border-2 border-[#0b6b2e]/90 bg-[#0b6b2e]/20 shadow-[0_0_16px_rgba(11,107,46,.45)]" />
            <div className="absolute left-1/2 top-[6px] h-[10px] w-[10px] -translate-x-1/2 rounded-full bg-[#d4af37] shadow-[0_0_14px_rgba(212,175,55,.9)]" />
          </div>
          <motion.div
            className="absolute inset-x-[-3px] top-[-10px] h-[26px] rounded-sm border border-cyan-200/60 bg-gradient-to-b from-cyan-300/25 to-[#02161d]"
            style={{ transformOrigin: "left center" }}
            animate={opening ? { y: -78, rotate: -26, opacity: 0 } : { y: 0, rotate: 0, opacity: 1 }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="absolute inset-y-0 left-1/2 w-[16px] -translate-x-1/2" style={{ background: "linear-gradient(to bottom,#c91212,#8a0a0a,#d4af37)", boxShadow: "0 0 10px rgba(212,175,55,.7)" }} />
          </motion.div>
          {hover && !opening &&
            SPARKS.map((s, i) => (
              <motion.span
                key={i}
                className="absolute left-1/2 top-1/2 h-1 w-1 rounded-full bg-[#d4af37] shadow-[0_0_10px_rgba(212,175,55,1)]"
                initial={{ x: 0, y: 0, opacity: 0, scale: 0 }}
                animate={{ x: s.x, y: s.y, opacity: [0, 1, 0], scale: [0, 1.4, 0] }}
                transition={{ duration: 1.1, repeat: Infinity, delay: s.delay }}
              />
            ))}
        </div>
      </motion.button>
      <div className="mt-7 text-center">
        <div className="glow-text text-lg tracking-[0.28em] text-cyan-100 sm:text-xl">Open Your Gift</div>
        <div className="mt-2 text-xs tracking-wide text-white/45 sm:text-sm">A little surprise is waiting for you...</div>
      </div>
    </div>
  );
}
