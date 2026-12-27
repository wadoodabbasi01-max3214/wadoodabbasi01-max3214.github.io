"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { WorkItem } from "@/lib/types";
import styles from "./inkFilmBand.module.css";

export default function InkFilmBand({
  items,
  reverse = false,
  duration = 34,
}: {
  items: WorkItem[];
  reverse?: boolean;
  onOpen?: (item: WorkItem) => void;
  duration?: number;
}) {
  const bandRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = bandRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: "80px 0px", threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (items.length === 0) return null;

  const sequence = items;

  const renderFrame = (item: WorkItem, copy: number, index: number) => (
    <span key={`${copy}-${index}-${item.id}`} className={styles.frame} aria-hidden="true">
      <img src={item.image} alt="" width={320} height={180} loading="lazy" decoding="async" draggable={false} />
    </span>
  );

  const renderSet = (copy: number) => (
    <div className={styles.set} aria-hidden={copy === 1 ? true : undefined}>
      {sequence.map((item, i) => (
        <span key={`cell-${copy}-${i}`} className={styles.cell}>
          {renderFrame(item, copy, i)}
          <span className={styles.sep} aria-hidden="true" />
        </span>
      ))}
    </div>
  );

  return (
    <div
      ref={bandRef}
      className={`${styles.band} ${reverse ? styles.reverse : ""}`}
      aria-hidden="true"
      data-cam-section="reel"
      data-cam-group
      data-cam-parallax="far"
      data-visible={visible ? "true" : "false"}
    >
      <div className={styles.track} style={{ "--dur": `${duration}s` } as CSSProperties}>
        {renderSet(0)}
        {renderSet(1)}
      </div>
    </div>
  );
}
