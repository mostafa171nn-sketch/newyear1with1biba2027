"use client";

import { motion } from "framer-motion";

export default function BirthdayMessage() {
  return (
    <motion.div
      className="pointer-events-none absolute inset-x-0 top-[11%] z-20 flex flex-col items-center px-5 text-center"
      initial={{ opacity: 0, y: 24, filter: "blur(12px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
    >
      <h1 className="font-display text-3xl leading-tight text-white drop-shadow-[0_0_18px_rgba(255,255,255,.5)] sm:text-5xl md:text-6xl">
        Happy New Years, Habiba <span className=" relative inline-block align-baseline "><span className="text-rose-300 block mt-2">❤️</span><span aria-hidden="true" className="pointer-events-none absolute right-[-0.2em] top-[-0.20em] h-[0.52em] w-[0.48em] rotate-[40deg] rounded-[40%_45%_30%_40%] bg-gradient-to-tl from-[#ff6b6b] via-[#c81e2e] to-[#7f0f1f] shadow-[0_0_10px_rgba(120,220,255,0.35)] block mt-2"><span className="absolute inset-0 rounded-[inherit] opacity-40 bg-[linear-gradient(to_bottom_right,transparent,rgba(255,255,255,0.45),transparent)]" /><span className="absolute -bottom-[0.07em] left-[-0.01em] h-[0.18em] w-[0.52em] rounded-full bg-white shadow-[0_0_4px_rgba(255,255,255,0.9)]" /><span className="absolute -center-[0.06em] -top-[0.1em] h-[0.14em] w-[0.14em] rounded-full bg-white shadow-[0_0_3px_rgba(255,255,255,0.9)]" /></span></span>
      </h1>
      <motion.p
        className="mt-4 max-w-2xl font-body text-sm tracking-wide text-white/80 sm:text-base"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7, duration: 1.2 }}
      >
        May your life always bloom with happiness, love, and beautiful moments.
      </motion.p>
    </motion.div>
  );
}
