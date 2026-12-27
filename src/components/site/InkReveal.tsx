"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ChangeEvent, PointerEvent as ReactPointerEvent } from "react";
import { motion, useInView } from "framer-motion";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { ChevronsLeftRight } from "lucide-react";
import type { Comparison } from "@/lib/types";
import InkTitle from "./InkTitle";
import ink from "./ink.module.css";
import styles from "./inkReveal.module.css";

function clampPos(v: number) {
  return Math.max(6, Math.min(94, v));
}

function easeInOut(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function RevealCard({ item, index, reduce }: { item: Comparison; index: number; reduce: boolean }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(50);
  const touchedRef = useRef(false);
  const ranRef = useRef(false);
  const inView = useInView(frameRef, { amount: 0.45 });

  useEffect(() => {
    if (reduce || !inView || ranRef.current) return;
    ranRef.current = true;
    const keys: [number, number][] = [
      [50, 78],
      [78, 24],
      [24, 60],
      [60, 50],
    ];
    const seg = 1150;
    const total = keys.length * seg;
    let raf = 0;
    let t0 = 0;
    const tick = (now: number) => {
      if (touchedRef.current) return;
      if (!t0) t0 = now;
      const elapsed = now - t0;
      const t = Math.min(1, elapsed / total);
      const k = Math.min(keys.length - 1, Math.floor(elapsed / seg));
      const local = easeInOut(Math.min(1, (elapsed - k * seg) / seg));
      const [a, b] = keys[k];
      setPos(clampPos(a + (b - a) * local));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    const timer = window.setTimeout(() => {
      raf = requestAnimationFrame(tick);
    }, 520 + index * 140);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [inView, reduce, index]);

  const onScrub = (event: ChangeEvent<HTMLInputElement>) => {
    touchedRef.current = true;
    setPos(clampPos(Number(event.target.value)));
  };

  const onTilt = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (reduce || event.pointerType === "touch") return;
    const el = frameRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    el.style.setProperty("--tx", `${(ny * -7).toFixed(2)}deg`);
    el.style.setProperty("--ty", `${(nx * 9).toFixed(2)}deg`);
    el.style.setProperty("--mx", `${((nx + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${((ny + 0.5) * 100).toFixed(1)}%`);
  };

  const onTiltLeave = () => {
    const el = frameRef.current;
    if (!el) return;
    el.style.setProperty("--tx", "0deg");
    el.style.setProperty("--ty", "0deg");
    el.style.setProperty("--mx", "50%");
    el.style.setProperty("--my", "50%");
  };

  return (
    <motion.article
      className={styles.card}
      initial={reduce ? false : { opacity: 0, y: 54, scale: 0.96, rotateX: 8 }}
      whileInView={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.85, delay: reduce ? 0 : index * 0.12, ease: [0.16, 1, 0.3, 1] }}
    >
      <div
        ref={frameRef}
        className={styles.frame}
        style={{ "--pos": `${pos}%` } as CSSProperties}
        onPointerMove={onTilt}
        onPointerLeave={onTiltLeave}
        data-cam-focus="frame"
      >
        <span className={styles.barrel} aria-hidden="true" />
        <span className={styles.glare} aria-hidden="true" />

        <img
          className={styles.after}
          src={item.afterImage}
          alt="Reworked cover"
          draggable={false}
          loading="lazy"
          decoding="async"
        />
        <div className={styles.before}>
          <img
            className={styles.beforeImg}
            src={item.beforeImage}
            alt="Original cover"
            draggable={false}
            loading="lazy"
            decoding="async"
          />
        </div>
        <span className={styles.beforeTint} aria-hidden="true" />

        <span className={styles.vignette} aria-hidden="true" />

        <span className={styles.seam} aria-hidden="true">
          <i className={styles.seamC} />
          <i className={styles.seamM} />
          <i className={styles.seamY} />
          <i className={styles.seamCore} />
        </span>

        <span className={styles.cropTl} aria-hidden="true" />
        <span className={styles.cropTr} aria-hidden="true" />
        <span className={styles.cropBl} aria-hidden="true" />
        <span className={styles.cropBr} aria-hidden="true" />

        <span className={styles.knob} aria-hidden="true">
          <span className={styles.knobRing} />
          <ChevronsLeftRight size={18} strokeWidth={2.6} />
        </span>
        <input
          className={styles.scrubber}
          type="range"
          min={6}
          max={94}
          step={0.5}
          value={pos}
          onChange={onScrub}
          aria-label="Drag to reveal the original and the reworked cover"
        />
      </div>
    </motion.article>
  );
}

export default function InkReveal({ comparisons }: { comparisons: Comparison[] }) {
  const reduce = useReducedMotion() === true;
  const list = comparisons.filter((c) => c.visible !== false).slice(0, 2);
  if (!list.length) return null;

  return (
    <section className={`${ink.section} ${styles.section}`} id="reveals" data-zone data-cam-section="reveals" aria-label="Before and after">
      <div className={ink.container}>
        <div className={styles.head} data-cam-parallax="mid">
          <InkTitle text="Before." accent="After." />
          <p className={styles.note}>Drag the prism. Same video, new cover.</p>
        </div>

        <div className={styles.grid} data-cam-group>
          {list.map((item, i) => (
            <RevealCard key={item.id} item={item} index={i} reduce={reduce} />
          ))}
        </div>
      </div>
    </section>
  );
}
