"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ToolId } from "@/lib/types";
import { TOOL_LABELS } from "@/lib/customize";
import styles from "./toolDock.module.css";

const GLOW: Record<ToolId, string> = {
  photoshop: "#31a8ff",
  illustrator: "#ff9a00",
  aftereffects: "#9999ff",
  premiere: "#ea77ff",
  lightroom: "#31a8ff",
  figma: "#f24e1e",
  blender: "#e87d0d",
};

const FIGMA_PATH =
  "M15.852 8.981h-4.588V0h4.588c2.476 0 4.49 2.014 4.49 4.49s-2.014 4.491-4.49 4.491zM12.735 7.51h3.117c1.665 0 3.019-1.355 3.019-3.019s-1.355-3.019-3.019-3.019h-3.117V7.51zm0 1.471H8.148c-2.476 0-4.49-2.014-4.49-4.49S5.672 0 8.148 0h4.588v8.981zm-4.587-7.51c-1.665 0-3.019 1.355-3.019 3.019s1.354 3.02 3.019 3.02h3.117V1.471H8.148zm4.587 15.019H8.148c-2.476 0-4.49-2.014-4.49-4.49s2.014-4.49 4.49-4.49h4.588v8.98zM8.148 8.981c-1.665 0-3.019 1.355-3.019 3.019s1.355 3.019 3.019 3.019h3.117V8.981H8.148zM8.172 24c-2.489 0-4.515-2.014-4.515-4.49s2.014-4.49 4.49-4.49h4.588v4.441c0 2.503-2.047 4.539-4.563 4.539zm-.024-7.51a3.023 3.023 0 0 0-3.019 3.019c0 1.665 1.365 3.019 3.044 3.019 1.705 0 3.093-1.376 3.093-3.068v-2.97H8.148zm7.704 0h-.098c-2.476 0-4.49-2.014-4.49-4.49s2.014-4.49 4.49-4.49h.098c2.476 0 4.49 2.014 4.49 4.49s-2.014 4.49-4.49 4.49zm-.097-7.509c-1.665 0-3.019 1.355-3.019 3.019s1.355 3.019 3.019 3.019h.098c1.665 0 3.019-1.355 3.019-3.019s-1.355-3.019-3.019-3.019h-.098z";

const BLENDER_PATH =
  "M12.51 13.214c.046-.8.438-1.506 1.03-2.006a3.424 3.424 0 0 1 2.212-.79c.85 0 1.631.3 2.211.79.592.5.983 1.206 1.028 2.005.045.823-.285 1.586-.865 2.153a3.389 3.389 0 0 1-2.374.938 3.393 3.393 0 0 1-2.376-.938c-.58-.567-.91-1.33-.865-2.152M7.35 14.831c.006.314.106.922.256 1.398a7.372 7.372 0 0 0 1.593 2.757 8.227 8.227 0 0 0 2.787 2.001 8.947 8.947 0 0 0 3.66.76 8.964 8.964 0 0 0 3.657-.772 8.285 8.285 0 0 0 2.785-2.01 7.428 7.428 0 0 0 1.592-2.762 6.964 6.964 0 0 0 .25-3.074 7.123 7.123 0 0 0-1.016-2.779 7.764 7.764 0 0 0-1.852-2.043h.002L13.566 2.55l-.02-.015c-.492-.378-1.319-.376-1.86.002-.547.382-.609 1.015-.123 1.415l-.001.001 3.126 2.543-9.53.01h-.013c-.788.001-1.545.518-1.695 1.172-.154.665.38 1.217 1.2 1.22V8.9l4.83-.01-8.62 6.617-.034.025c-.813.622-1.075 1.658-.563 2.313.52.667 1.625.668 2.447.004L7.414 14s-.069.52-.063.831zm12.09 1.741c-.97.988-2.326 1.548-3.795 1.55-1.47.004-2.827-.552-3.797-1.538a4.51 4.51 0 0 1-1.036-1.622 4.282 4.282 0 0 1 .282-3.519 4.702 4.702 0 0 1 1.153-1.371c.942-.768 2.141-1.183 3.396-1.185 1.256-.002 2.455.41 3.398 1.175.48.391.87.854 1.152 1.367a4.28 4.28 0 0 1 .522 1.706 4.236 4.236 0 0 1-.239 1.811 4.54 4.54 0 0 1-1.035 1.626";

const ADOBE: Partial<Record<ToolId, { bg: string; fg: string; letters: string }>> = {
  photoshop: { bg: "#001e36", fg: "#31a8ff", letters: "Ps" },
  illustrator: { bg: "#330000", fg: "#ff9a00", letters: "Ai" },
  aftereffects: { bg: "#00005b", fg: "#9999ff", letters: "Ae" },
  premiere: { bg: "#00005b", fg: "#ea77ff", letters: "Pr" },
  lightroom: { bg: "#001e36", fg: "#31a8ff", letters: "Lr" },
};

function ToolMark({ id }: { id: ToolId }) {
  const adobe = ADOBE[id];
  if (adobe) {
    return (
      <svg viewBox="0 0 48 48" className={styles.mark} aria-hidden="true">
        <rect width="48" height="48" rx="11" fill={adobe.bg} />
        <rect x="0.5" y="0.5" width="47" height="47" rx="10.5" fill="none" stroke="rgba(255,255,255,0.16)" />
        <text
          x="24"
          y="31.5"
          textAnchor="middle"
          fontFamily="Inter Tight, Helvetica, Arial, sans-serif"
          fontWeight="700"
          fontSize="21"
          letterSpacing="-0.5"
          fill={adobe.fg}
        >
          {adobe.letters}
        </text>
      </svg>
    );
  }
  if (id === "figma") {
    return (
      <svg viewBox="0 0 24 24" className={styles.mark} aria-hidden="true">
        <defs>
          <linearGradient id="tool-figma-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f24e1e" />
            <stop offset="38%" stopColor="#ff7262" />
            <stop offset="62%" stopColor="#a259ff" />
            <stop offset="82%" stopColor="#1abcfe" />
            <stop offset="100%" stopColor="#0acf83" />
          </linearGradient>
        </defs>
        <rect x="3" y="3" width="18" height="18" rx="5" fill="#0f1320" stroke="rgba(255,255,255,0.16)" />
        <path d={FIGMA_PATH} fill="url(#tool-figma-grad)" transform="translate(5.2 5.2) scale(0.57)" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={styles.mark} aria-hidden="true">
      <rect x="1" y="1" width="22" height="22" rx="6" fill="#15171f" stroke="rgba(255,255,255,0.16)" />
      <path d={BLENDER_PATH} fill="#e87d0d" transform="translate(3.4 3.4) scale(0.72)" />
    </svg>
  );
}

export default function ToolDock({ tools }: { tools: ToolId[] }) {
  const reduce = useReducedMotion();
  if (!tools.length) return null;
  return (
    <div className={styles.dockWrap}>
      <span className={styles.caption}>Built in</span>
      <ul className={styles.dock} aria-label="Design tools used">
        {tools.map((id, i) => (
          <motion.li
            key={id}
            className={styles.item}
            style={{ ["--tool-glow" as string]: GLOW[id] }}
            initial={reduce ? false : { opacity: 0, y: 14, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.7 + i * 0.06, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className={styles.tile} title={TOOL_LABELS[id]} role="img" aria-label={TOOL_LABELS[id]}>
              <ToolMark id={id} />
              <span className={styles.sheen} aria-hidden="true" />
            </span>
            <span className={styles.srOnly}>{TOOL_LABELS[id]}</span>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
