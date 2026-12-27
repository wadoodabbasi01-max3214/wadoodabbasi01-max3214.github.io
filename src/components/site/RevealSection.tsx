"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { ChevronsLeftRight, Sparkles } from "lucide-react";
import type { Comparison } from "@/lib/types";
import shared from "./shared.module.css";
import styles from "./reveal.module.css";

const MIN = 4;
const MAX = 96;

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

function CompareCard({ item, index }: { item: Comparison; index: number }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(56);
  const manualUntil = useRef(0);
  const dragging = useRef(false);
  const [moved, setMoved] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = frameRef.current;
      if (!el || dragging.current || performance.now() < manualUntil.current) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const raw = (vh * 0.88 - rect.top) / (vh * 0.88 - vh * 0.18 + rect.height);
      const p = clamp(raw, 0, 1);
      const eased = p * p * (3 - 2 * p);
      const next = MIN + eased * (MAX - MIN);
      setPos((prev) => (Math.abs(prev - next) > 0.4 ? next : prev));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const setFromX = useCallback((clientX: number) => {
    const el = frameRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setPos(clamp(((clientX - rect.left) / rect.width) * 100, MIN, MAX));
  }, []);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    setMoved(true);
    frameRef.current?.setPointerCapture(event.pointerId);
    setFromX(event.clientX);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    setFromX(event.clientX);
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    dragging.current = false;
    manualUntil.current = performance.now() + 5000;
    if (frameRef.current?.hasPointerCapture(event.pointerId)) {
      frameRef.current.releasePointerCapture(event.pointerId);
    }
  };

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    let next = pos;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = pos - 4;
    else if (event.key === "ArrowRight" || event.key === "ArrowUp") next = pos + 4;
    else if (event.key === "Home") next = MIN;
    else if (event.key === "End") next = MAX;
    else return;
    event.preventDefault();
    manualUntil.current = performance.now() + 5000;
    setMoved(true);
    setPos(clamp(next, MIN, MAX));
  };

  return (
    <article className={styles.card}>
      <div className={styles.cardHead}>
        <span className={styles.cardNo}>{String(index + 1).padStart(2, "0")}</span>
        <h3 className={styles.cardTitle}>{item.title}</h3>
        {item.result ? (
          <span className={styles.result}>
            <Sparkles size={13} aria-hidden="true" />
            {item.result}
          </span>
        ) : null}
      </div>

      <div
        ref={frameRef}
        className={styles.frame}
        style={{ ["--pos" as string]: `${pos}%` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div className={styles.layer}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className={styles.beforeImg}
            src={item.beforeImage}
            alt={`${item.title}, ${item.beforeLabel.toLowerCase()} thumbnail`}
            draggable={false}
            loading="lazy"
          />
        </div>
        <div className={`${styles.layer} ${styles.afterLayer}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className={styles.afterImg}
            src={item.afterImage}
            alt={`${item.title}, ${item.afterLabel.toLowerCase()} thumbnail`}
            draggable={false}
            loading="lazy"
          />
        </div>

        <span className={`${styles.tag} ${styles.tagBefore}`}>{item.beforeLabel || "Before"}</span>
        <span className={`${styles.tag} ${styles.tagAfter}`}>{item.afterLabel || "After"}</span>

        <div className={styles.divider} aria-hidden="true">
          <span className={styles.dividerLine} />
          <span className={styles.handle}>
            <ChevronsLeftRight size={20} />
          </span>
        </div>

        <div
          className={styles.slider}
          role="slider"
          tabIndex={0}
          aria-label={`Compare before and after for ${item.title}`}
          aria-valuemin={MIN}
          aria-valuemax={MAX}
          aria-valuenow={Math.round(pos)}
          aria-valuetext={`${Math.round(pos)}% after`}
          onKeyDown={onKey}
        />
      </div>

      <div className={styles.cardFoot}>
        <p className={styles.note}>{item.note}</p>
        <span className={styles.hint} data-moved={moved ? "true" : "false"}>
          {moved ? "Nice. Keep dragging" : "Drag the line"}
        </span>
      </div>
    </article>
  );
}

export default function RevealSection({ comparisons }: { comparisons: Comparison[] }) {
  const items = comparisons.filter((c) => c.visible !== false).slice(0, 2);
  if (!items.length) return null;

  return (
    <section className={`${shared.section} ${styles.section}`} id="reveals">
      <div className={shared.container}>
        <div className={shared.head}>
          <span className={shared.eyebrow}>
            <span className={shared.eyebrowNo}>01</span> Before / after
          </span>
          <h2 className={shared.title}>
            Same video. <span className={shared.titleAccent}>New click.</span>
          </h2>
          <p className={shared.lead}>Scroll to sweep. Drag the line to compare.</p>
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
