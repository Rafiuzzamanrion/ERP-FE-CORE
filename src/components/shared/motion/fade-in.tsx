"use client";

import * as m from "framer-motion/m";
import type { ReactNode } from "react";

interface FadeInProps {
  children: ReactNode;
  /** Position in a list, so that items appear one after another. */
  index?: number;
  className?: string;
}

const STEP = 0.05;
const MAX_DELAY = 0.3;

export function FadeIn({ children, index = 0, className }: FadeInProps) {
  return (
    <m.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.2,
        ease: "easeOut",
        delay: Math.min(index * STEP, MAX_DELAY),
      }}
      className={className}
    >
      {children}
    </m.div>
  );
}
