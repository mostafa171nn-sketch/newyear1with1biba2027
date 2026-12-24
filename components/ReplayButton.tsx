"use client";

import { motion } from "framer-motion";

type Props = { onClick: () => void };

export default function ReplayButton({ onClick }: Props) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      className="absolute bottom-6 left-[8em] z-30 -translate-x-1/2 rounded-full border border-white/25 bg-black/40 px-6 py-2.5 text-xs tracking-[0.25em] text-white/80 backdrop-blur-sm transition-colors hover:border-cyan-200/70 hover:text-cyan-100 sm:bottom-9 sm:text-sm"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.96 }}
      transition={{ delay: 2, duration: 0.9 }}
    >
      Experience Again
    </motion.button>
  );
}
