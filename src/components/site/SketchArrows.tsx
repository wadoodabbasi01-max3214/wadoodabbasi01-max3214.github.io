"use client";

import { motion } from "framer-motion";
import type { Variants } from "framer-motion";
import styles from "./site.module.css";

type ArrowProps = { variant: "down" | "side" | "loop"; flip?: boolean; className?: string };

const PATHS: Record<ArrowProps["variant"], string[]> = {
  down: ["M14 4 C 8 30, 20 52, 12 88", "M2 74 C 8 83, 11 88, 12 92 C 17 84, 22 78, 28 72"],
  side: ["M4 22 C 34 6, 74 8, 108 20", "M92 8 C 100 13, 106 17, 112 21 C 102 25, 94 30, 86 36"],
  loop: ["M8 12 C 44 -4, 92 6, 96 34 C 100 60, 56 68, 30 56", "M40 46 C 34 51, 30 55, 27 59 C 36 61, 44 62, 52 62"],
};

export default function SketchArrow({ variant, flip, className }: ArrowProps) {
  const paths = PATHS[variant];
  const draw: Variants = {
    hidden: { pathLength: 0, opacity: 0 },
    show: (i: number) => ({
      pathLength: 1,
      opacity: 1,
      transition: {
        pathLength: { delay: 0.12 * i, duration: 0.7, ease: [0.22, 1, 0.36, 1] },
        opacity: { delay: 0.12 * i, duration: 0.15 },
      },
    }),
  };
  return (
    <svg
      className={`${styles.sketchArrow} ${styles[`sketchArrow_${variant}`] ?? ""} ${className ?? ""}`}
      viewBox="0 0 116 96"
      fill="none"
      aria-hidden="true"
      style={flip ? { transform: "scaleX(-1)" } : undefined}
    >
      {paths.map((d, i) => (
        <motion.path
          key={i}
          d={d}
          stroke="currentColor"
          strokeWidth={i === 0 ? 3 : 2.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          variants={draw}
          custom={i}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.4 }}
        />
      ))}
    </svg>
  );
}
