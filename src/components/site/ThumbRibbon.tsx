"use client";

import { useMemo } from "react";
import styles from "./forge.module.css";

export default function ThumbRibbon({ images }: { images: string[] }) {
  const rows = useMemo(() => {
    const pool = images.filter(Boolean);
    if (!pool.length) return [[], []];
    const half = Math.max(6, Math.floor(pool.length / 2));
    const a = pool.slice(0, half);
    const b = pool.slice(half).length ? pool.slice(half) : pool;
    const repeat = (list: string[], offset: number) =>
      Array.from({ length: 14 }, (_, i) => list[(i + offset) % list.length]);
    return [repeat(a, 0), repeat(b, 3)];
  }, [images]);

  if (!rows[0].length) return null;

  return (
    <div className={styles.ribbon} aria-hidden="true">
      <div className={styles.ribbonInner}>
        {rows.map((row, r) => (
          <div key={r} className={`${styles.ribbonRow} ${r === 1 ? styles.ribbonRowAlt : ""}`}>
            <div className={styles.ribbonTrack}>
              {[...row, ...row].map((src, i) => (
                <span key={`${r}-${i}`} className={styles.ribbonItem}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" loading="lazy" decoding="async" draggable={false} />
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
