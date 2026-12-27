"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowDown, ArrowUpRight, Play } from "lucide-react";
import type { Settings } from "@/lib/types";
import { INTRO_DONE_EVENT, introWillPlay } from "@/lib/intro";
import { pointerState } from "@/lib/scroll";
import styles from "./forge.module.css";

const EASE = [0.16, 1, 0.3, 1] as const;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function useIntroGate() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!introWillPlay()) {
      setReady(true);
      return;
    }
    const onDone = () => setReady(true);
    window.addEventListener(INTRO_DONE_EVENT, onDone);
    return () => window.removeEventListener(INTRO_DONE_EVENT, onDone);
  }, []);
  return ready;
}

export default function StageHero({ settings }: { settings: Settings }) {
  const ready = useIntroGate();
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const drag = useRef({ active: false, x: 0, y: 0, id: -1 });
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -130]);
  const opacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.08]);
  const cueOpacity = useTransform(scrollYProgress, [0, 0.25], [1, 0]);

  const show = ready || Boolean(reduce);

  const onPointerDown = useCallback((event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest("a,button")) return;
    drag.current = { active: true, x: event.clientX, y: event.clientY, id: event.pointerId };
    pointerState.dragging = true;
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }, []);

  const onPointerMove = useCallback((event: React.PointerEvent<HTMLElement>) => {
    if (!drag.current.active) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    drag.current.x = event.clientX;
    drag.current.y = event.clientY;
    pointerState.biasX = clamp(pointerState.biasX + dx * 0.0045, -1.1, 1.1);
    pointerState.biasY = clamp(pointerState.biasY - dy * 0.0035, -0.8, 0.8);
  }, []);

  const endDrag = useCallback((event: React.PointerEvent<HTMLElement>) => {
    if (!drag.current.active) return;
    drag.current.active = false;
    pointerState.dragging = false;
    try {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    } catch {
      /* pointer already released */
    }
  }, []);

  return (
    <section
      ref={ref}
      className={styles.hero}
      id="top"
      data-zone
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      style={{ touchAction: "pan-y" }}
    >
      <span className={styles.heroGlow} aria-hidden="true" />

      <motion.div className={styles.heroInner} style={{ y, opacity }}>
        <motion.span
          className={styles.heroKicker}
          initial={{ opacity: 0, y: 14 }}
          animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
          transition={{ duration: 0.7, ease: EASE }}
        >
          <span className={styles.liveDot} aria-hidden="true" />
          {settings.eyebrow || "3,000+ thumbnails"}
        </motion.span>

        <h1 className={styles.heroTitle}>
          <span className={styles.heroLine}>
            <motion.span
              className={styles.heroLineInner}
              initial={{ y: "112%" }}
              animate={show ? { y: "0%" } : { y: "112%" }}
              transition={{ duration: 0.95, delay: 0.08, ease: EASE }}
            >
              {settings.headline}
            </motion.span>
          </span>
          <span className={styles.heroLine}>
            <motion.span
              className={styles.heroLineInner}
              initial={{ y: "112%" }}
              animate={show ? { y: "0%" } : { y: "112%" }}
              transition={{ duration: 0.95, delay: 0.2, ease: EASE }}
            >
              <span className={styles.heroAccent}>{settings.headlineAccent}</span>
            </motion.span>
          </span>
        </h1>

        <motion.p
          className={styles.heroSub}
          initial={{ opacity: 0, y: 18 }}
          animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
          transition={{ duration: 0.8, delay: 0.42, ease: EASE }}
        >
          {settings.body}
        </motion.p>

        <motion.div
          className={styles.heroActions}
          initial={{ opacity: 0, y: 18 }}
          animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
          transition={{ duration: 0.8, delay: 0.54, ease: EASE }}
        >
          <a href="#work" className={`${styles.btn} ${styles.btnPrimary}`}>
            {settings.ctaLabel || "See the portfolio"}
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>
          <a href="#proof" className={`${styles.btn} ${styles.btnGhost}`}>
            <Play size={14} aria-hidden="true" />
            {settings.ctaSecondary || "See the proof"}
          </a>
        </motion.div>
      </motion.div>

      <motion.div className={styles.heroCue} style={{ opacity: cueOpacity }} aria-hidden="true">
        <span className={styles.cueTrack} />
        <span>Scroll to fly</span>
        <ArrowDown size={13} />
      </motion.div>
    </section>
  );
}
