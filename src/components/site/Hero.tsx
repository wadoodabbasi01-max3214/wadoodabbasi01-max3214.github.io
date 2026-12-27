"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import { motion } from "framer-motion";
import { ArrowDown, ArrowRight, Play, RotateCw } from "lucide-react";
import type { Settings } from "@/lib/types";
import type { SiteSummary } from "@/lib/summary";
import shared from "./shared.module.css";
import styles from "./hero.module.css";

const EASE = [0.22, 1, 0.36, 1] as const;

function CountUp({ value, decimals = 0, suffix = "" }: { value: number; decimals?: number; suffix?: string }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(value);
      return;
    }
    let raf = 0;
    const start = performance.now() + 350;
    const duration = 1400;
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / duration));
      setShown(value * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return (
    <span>
      {shown.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      {suffix}
    </span>
  );
}

export default function Hero({
  settings,
  images,
  summary,
}: {
  settings: Settings;
  images: string[];
  summary: SiteSummary;
}) {
  const ringRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const state = useRef({ rot: 0, vel: 0, tilt: -9, targetTilt: -9, dragging: false, lastX: 0, visible: true, reduce: false });
  const [hint, setHint] = useState(true);

  const cards = useMemo(() => {
    const pool = images.filter(Boolean);
    if (!pool.length) return [];
    return Array.from({ length: Math.min(10, Math.max(6, pool.length)) }, (_, i) => pool[i % pool.length]);
  }, [images]);

  useEffect(() => {
    const el = ringRef.current;
    const wrap = wrapRef.current;
    if (!el || !wrap) return;
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    state.current.reduce = reduceQuery.matches;

    const apply = () => {
      const s = state.current;
      const scrollP = Math.min(1.2, window.scrollY / Math.max(window.innerHeight, 1));
      el.style.transform = `translateY(${scrollP * -70}px) rotateX(${s.tilt}deg) rotateY(${s.rot}deg) scale(${1 - scrollP * 0.12})`;
      wrap.style.setProperty("--scroll-p", String(scrollP));
    };

    let raf = 0;
    const loop = () => {
      const s = state.current;
      if (!s.reduce && s.visible) {
        if (!s.dragging) {
          s.rot += 0.1 + s.vel;
          s.vel *= 0.94;
        }
        s.tilt += (s.targetTilt - s.tilt) * 0.06;
        apply();
      }
      raf = requestAnimationFrame(loop);
    };

    const io = new IntersectionObserver((entries) => {
      state.current.visible = entries[0]?.isIntersecting ?? true;
    });
    io.observe(wrap);

    const onMotion = () => {
      state.current.reduce = reduceQuery.matches;
      apply();
    };
    reduceQuery.addEventListener("change", onMotion);
    apply();
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      reduceQuery.removeEventListener("change", onMotion);
    };
  }, []);

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const s = state.current;
    const rect = event.currentTarget.getBoundingClientRect();
    if (s.dragging) {
      const dx = event.clientX - s.lastX;
      s.lastX = event.clientX;
      s.rot += dx * 0.32;
      s.vel = dx * 0.12;
      if (Math.abs(dx) > 3) setHint(false);
    } else if (!s.reduce) {
      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;
      s.targetTilt = -9 - ny * 12;
      if (wrapRef.current) wrapRef.current.style.setProperty("--mx", nx.toFixed(3));
    }
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const s = state.current;
    s.dragging = true;
    s.lastX = event.clientX;
    s.vel = 0;
    event.currentTarget.setPointerCapture(event.pointerId);
    setHint(false);
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    state.current.dragging = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const onKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") state.current.rot -= 24;
    if (event.key === "ArrowRight") state.current.rot += 24;
  };

  const headline = settings.headline || "Thumbnails people";
  const accent = settings.headlineAccent || "click.";
  const words = `${headline} ${accent}`.split(" ");

  return (
    <section className={styles.hero} id="top" aria-label="Introduction">
      <div className={styles.glowA} aria-hidden="true" />
      <div className={styles.glowB} aria-hidden="true" />

      <div className={`${shared.container} ${styles.grid}`}>
        <div className={styles.copy}>
          <motion.div
            className={shared.eyebrow}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE, delay: 0.1 }}
          >
            <span className={styles.dot} aria-hidden="true" />
            {settings.eyebrow || "3,000+ thumbnails"}
          </motion.div>

          <h1 className={styles.title} aria-label={`${headline} ${accent}`}>
            {words.map((word, i) => {
              const isAccent = i >= headline.split(" ").length;
              return (
                <span key={`${word}-${i}`} className={styles.wordMask} aria-hidden="true">
                  <motion.span
                    className={isAccent ? styles.accentWord : styles.plainWord}
                    initial={{ y: "108%", rotate: 3 }}
                    animate={{ y: "0%", rotate: 0 }}
                    transition={{ duration: 0.85, ease: EASE, delay: 0.18 + i * 0.055 }}
                  >
                    {word}
                  </motion.span>
                </span>
              );
            })}
          </h1>

          <motion.p
            className={`${shared.lead} ${styles.lead}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE, delay: 0.5 }}
          >
            {settings.body || "Drag the ring. Feel the work."}
          </motion.p>

          <motion.div
            className={styles.ctas}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE, delay: 0.62 }}
          >
            <a href="#work" className={`${shared.btn} ${shared.btnPrimary}`}>
              {settings.ctaLabel || "See the portfolio"}
              <ArrowRight size={17} aria-hidden="true" />
            </a>
            <a href="#proof" className={`${shared.btn} ${shared.btnGhost}`}>
              <Play size={15} aria-hidden="true" />
              {settings.ctaSecondary || "See the proof"}
            </a>
          </motion.div>

          <motion.dl
            className={styles.stats}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE, delay: 0.74 }}
          >
            <div>
              <dt>Thumbnails done</dt>
              <dd>
                <CountUp value={summary.done} suffix="+" />
              </dd>
            </div>
            <div>
              <dt>Client rating</dt>
              <dd>
                <CountUp value={summary.rating} decimals={1} />
                <span className={styles.unit}>/5</span>
              </dd>
            </div>
            <div>
              <dt>Avg CTR</dt>
              <dd>
                <CountUp value={summary.ctr} decimals={1} suffix="%" />
              </dd>
            </div>
          </motion.dl>
        </div>

        <motion.div
          ref={wrapRef}
          className={styles.stage}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.1, ease: EASE, delay: 0.25 }}
          onPointerMove={onPointerMove}
          onPointerDown={onPointerDown}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onKeyDown={onKey}
          tabIndex={0}
          role="group"
          aria-label="3D ring of thumbnails. Drag or use left and right arrow keys to spin."
        >
          <div className={styles.plinth} aria-hidden="true" />
          <div className={styles.camera}>
            <div className={styles.ring} ref={ringRef} style={{ "--count": Math.max(cards.length, 1) } as CSSProperties}>
              {cards.map((src, i) => (
                <div
                  key={`${src}-${i}`}
                  className={styles.card}
                  style={{ "--a": `${(360 / cards.length) * i}deg` } as CSSProperties}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" draggable={false} />
                </div>
              ))}
            </div>
          </div>
          <div className={styles.spinHint} data-hidden={hint ? "false" : "true"} aria-hidden="true">
            <RotateCw size={14} />
            Drag to spin
          </div>
        </motion.div>
      </div>

      <a href="#reveals" className={styles.scrollCue} aria-label="Scroll to before and after">
        <span>Scroll</span>
        <ArrowDown size={15} aria-hidden="true" />
      </a>
    </section>
  );
}
