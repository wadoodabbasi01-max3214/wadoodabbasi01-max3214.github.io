"use client";

import { useCallback, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { motion, useMotionValue, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import { ChevronsLeftRight } from "lucide-react";
import type { Comparison } from "@/lib/types";
import forge from "./riso.module.css";
import styles from "./risoReveal.module.css";
import RisoTitle from "./RisoTitle";

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function CompareCard({ item, index }: { item: Comparison; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const lock = useRef(0);
  const [readout, setReadout] = useState(50);

  const pos = useMotionValue(50);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const sweep = useTransform(scrollYProgress, [0.12, 0.86], [14, 86]);

  useMotionValueEvent(sweep, "change", (value) => {
    if (dragging.current || Date.now() < lock.current) return;
    const next = clamp(value, 4, 96);
    pos.set(next);
    setReadout(Math.round(next));
  });

  const clip = useTransform(pos, (v) => `inset(0 ${100 - v}% 0 0)`);
  const left = useTransform(pos, (v) => `${v}%`);

  const setFromClientX = useCallback(
    (clientX: number) => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const next = clamp(((clientX - rect.left) / rect.width) * 100, 2, 98);
      pos.set(next);
      setReadout(Math.round(next));
    },
    [pos],
  );

  const onDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    dragging.current = true;
    lock.current = Date.now() + 9000;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setFromClientX(event.clientX);
  };

  const onMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    lock.current = Date.now() + 9000;
    setFromClientX(event.clientX);
  };

  const onUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    dragging.current = false;
    lock.current = Date.now() + 9000;
    try {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    } catch {
      /* already released */
    }
  };

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    let delta = 0;
    if (event.key === "ArrowLeft") delta = -5;
    else if (event.key === "ArrowRight") delta = 5;
    else if (event.key === "Home") delta = -100;
    else if (event.key === "End") delta = 100;
    if (!delta) return;
    event.preventDefault();
    lock.current = Date.now() + 9000;
    const next = clamp(readout + delta, 2, 98);
    pos.set(next);
    setReadout(Math.round(next));
  };

  return (
    <motion.article
      className={styles.card}
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-70px" }}
      transition={{ duration: 0.65, delay: index * 0.1, ease: [0.22, 1, 0.36, 1] }}
    >
      <span className={forge.tape} aria-hidden="true" />
      <div className={styles.cardHead}>
        <div className={styles.cardTitles}>
          <span className={styles.cardNo} aria-hidden="true">
            {String(index + 1).padStart(2, "0")}
          </span>
          <h3 className={styles.cardTitle}>{item.title}</h3>
        </div>
      </div>

      <div
        ref={ref}
        className={styles.stage}
        role="slider"
        tabIndex={0}
        aria-label={`Compare before and after for ${item.title}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={readout}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onKeyDown={onKey}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className={styles.img}
          src={item.afterImage}
          alt={item.afterHeadline || `${item.title} after`}
          loading="lazy"
          draggable={false}
        />
        <motion.img
          className={`${styles.img} ${styles.imgBefore}`}
          src={item.beforeImage}
          alt={item.beforeHeadline || `${item.title} before`}
          loading="lazy"
          draggable={false}
          style={{ clipPath: clip }}
        />
        <span className={styles.shine} aria-hidden="true" />
        <span className={`${styles.tag} ${styles.tagLeft}`}>{item.beforeLabel || "Before"}</span>
        <span className={`${styles.tag} ${styles.tagRight}`}>{item.afterLabel || "After"}</span>
        <motion.span className={styles.divider} style={{ left }} aria-hidden="true">
          <span className={styles.handle}>
            <ChevronsLeftRight size={20} aria-hidden="true" />
          </span>
        </motion.span>
      </div>

      <div className={styles.foot}>
        <span className={styles.hint}>
          <ChevronsLeftRight size={13} aria-hidden="true" />
          Drag
        </span>
        <span className={styles.readout} aria-hidden="true">
          {readout}
        </span>
      </div>
    </motion.article>
  );
}

export default function RisoReveal({ comparisons }: { comparisons: Comparison[] }) {
  const items = comparisons.filter((c) => c.visible !== false).slice(0, 2);
  if (!items.length) return null;

  return (
    <section className={`${forge.section} ${styles.compact}`} id="reveals" data-zone>
      <span className={`${forge.reg} ${styles.regA} tfDrift`} aria-hidden="true" />
      <div className={`${forge.container} ${styles.wrap}`}>
        <div className={`${styles.headRow} tfRise`}>
          <div className={forge.head}>
            <span className={forge.eyebrow}>
              <span className={forge.eyebrowNo}>01</span> Before / after
            </span>
            <RisoTitle text="Same video." accent="New click." className={styles.heading} />
          </div>
        </div>

        <div className={styles.grid}>
          {items.map((item, i) => (
            <CompareCard key={item.id} item={item} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
