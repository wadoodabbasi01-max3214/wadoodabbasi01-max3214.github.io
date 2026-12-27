"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useInView, useReducedMotion } from "framer-motion";
import type { StatItem } from "@/lib/types";
import styles from "./site.module.css";

function parseStat(value: string) {
  const match = value.match(/^(\D*?)(\d+(?:\.\d+)?)(.*)$/);
  if (!match) return null;
  const number = Number(match[2]);
  if (!Number.isFinite(number)) return null;
  const decimals = match[2].includes(".") ? match[2].split(".")[1].length : 0;
  return { prefix: match[1], number, suffix: match[3], decimals };
}

function StatNumber({ value }: { value: string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const parsed = parseStat(value);
    if (!parsed || reduce || !inView) {
      setDisplay(value);
      return;
    }
    const controls = animate(0, parsed.number, {
      duration: 1.5,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => {
        setDisplay(`${parsed.prefix}${latest.toFixed(parsed.decimals)}${parsed.suffix}`);
      },
      onComplete: () => setDisplay(value),
    });
    return () => controls.stop();
  }, [inView, reduce, value]);

  return (
    <span ref={ref} className={styles.statValue}>
      {display}
    </span>
  );
}

export default function StatsBand({ stats }: { stats: StatItem[] }) {
  if (stats.length === 0) return null;
  return (
    <section className={styles.statsSection} aria-labelledby="stats-title">
      <h2 id="stats-title" className="sr-only">
        Results at a glance
      </h2>
      <div className={styles.statsInner}>
        {stats.map((stat, index) => (
          <div className={styles.stat} key={`${stat.label}-${index}`}>
            <StatNumber value={stat.value} />
            <span className={styles.statLabel}>{stat.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
