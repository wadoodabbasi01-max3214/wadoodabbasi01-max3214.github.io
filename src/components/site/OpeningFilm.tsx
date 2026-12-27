"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Transition } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { INTRO_REPLAY_EVENT, announceIntroDone, introWillPlay, markIntroSeen } from "@/lib/intro";
import styles from "./intro.module.css";

type Phase = "arrive" | "orbit" | "stats" | "lift";

const AT: Record<Phase, number> = { arrive: 0, orbit: 1500, stats: 3300, lift: 4800 };
const END = 5650;
const PANELS = 6;
const EASE = [0.22, 1, 0.36, 1] as const;

const OUT: Transition = { duration: 0.45, ease: "easeIn" };

function CountUp({ to, decimals = 0, suffix = "" }: { to: number; decimals?: number; suffix?: string }) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const duration = 1400;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(to * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return (
    <>
      {value.toFixed(decimals)}
      <span>{suffix}</span>
    </>
  );
}

const CARD_COUNT = 12;

function cardPositions(count: number) {
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    return { a, cx: Math.cos(a), sy: Math.sin(a) };
  });
}

export default function OpeningFilm({
  images,
  stats,
}: {
  images: string[];
  stats: { done: number; rating: number; ctr: number };
}) {
  const [active, setActive] = useState(false);
  const [phase, setPhase] = useState<Phase>("arrive");
  const [run, setRun] = useState(0);
  const timers = useRef<number[]>([]);
  const cards = useRef(Array.from({ length: CARD_COUNT }, (_, i) => images[i % Math.max(1, images.length)] || "")).current;
  const positions = useRef(cardPositions(CARD_COUNT)).current;

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  const finish = useCallback(() => {
    clearTimers();
    markIntroSeen();
    announceIntroDone();
    setActive(false);
  }, []);

  useEffect(() => {
    if (introWillPlay()) {
      setPhase("arrive");
      setActive(true);
    }
  }, []);

  useEffect(() => {
    const onReplay = () => {
      clearTimers();
      setPhase("arrive");
      setRun((r) => r + 1);
      setActive(true);
    };
    window.addEventListener(INTRO_REPLAY_EVENT, onReplay);
    return () => window.removeEventListener(INTRO_REPLAY_EVENT, onReplay);
  }, []);

  useEffect(() => {
    if (!active) return;
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    clearTimers();
    markIntroSeen();
    timers.current = [
      window.setTimeout(() => setPhase("orbit"), AT.orbit),
      window.setTimeout(() => setPhase("stats"), AT.stats),
      window.setTimeout(() => {
        setPhase("lift");
        announceIntroDone();
      }, AT.lift),
      window.setTimeout(() => {
        setActive(false);
      }, END),
    ];
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimers();
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = prevOverflow;
    };
  }, [active, run, finish]);

  if (!active) return null;

  const lifted = phase === "lift";
  const orbiting = phase === "orbit" || phase === "stats";

  return (
    <motion.div
      className={`${styles.film} ${lifted ? styles.lift : ""}`}
      data-phase={phase}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label="Thumbforge intro"
    >
      <div className={styles.bg} aria-hidden="true" />

      <div className={styles.top}>
        <span className={styles.brand}>
          <span className={styles.brandDot} aria-hidden="true" />
          THUMBFORGE
        </span>
        <button type="button" className={styles.skip} data-intro-skip onClick={finish}>
          Skip intro
          <ChevronRight size={15} aria-hidden="true" />
        </button>
      </div>

      <div className={`${styles.cards} ${phase === "orbit" ? styles.layerSpin : ""}`} aria-hidden="true">
        {positions.map((p, i) => {
          let target: { x: string; y: string; rotate: number; scale: number; opacity: number };
          if (phase === "arrive") {
            target = {
              x: `${p.cx * 38}vw`,
              y: `${p.sy * 34}vh`,
              rotate: p.a * (180 / Math.PI) * 0.25 + 8,
              scale: 1,
              opacity: 1,
            };
          } else if (phase === "orbit") {
            target = {
              x: `${p.cx * 36}vw`,
              y: `${p.sy * 34}vh`,
              rotate: 0,
              scale: 1,
              opacity: 1,
            };
          } else if (phase === "stats") {
            target = {
              x: `${(i - (CARD_COUNT - 1) / 2) * 13}vw`,
              y: `${i % 2 === 0 ? -30 : 30}vh`,
              rotate: i % 2 === 0 ? -6 : 6,
              scale: 0.6,
              opacity: 0.18,
            };
          } else {
            target = { x: "0vw", y: "-10vh", rotate: 0, scale: 0.7, opacity: 0 };
          }
          return (
            <motion.div
              key={i}
              className={styles.card}
              initial={{ x: `${p.cx * 72}vw`, y: `${p.sy * 66}vh`, rotate: p.a * 60, scale: 0.25, opacity: 0 }}
              animate={target}
              transition={{ duration: orbiting ? 1.05 : 0.9, delay: phase === "arrive" ? i * 0.045 : phase === "stats" ? i * 0.02 : 0, ease: EASE }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cards[i]} alt="" draggable={false} />
            </motion.div>
          );
        })}
      </div>

      <div className={styles.stage}>
        <AnimatePresence mode="wait">
          {phase === "arrive" ? (
            <motion.div
              key="arrive"
              className={styles.slab}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -24, filter: "blur(8px)" }}
              transition={OUT}
            >
              <motion.span
                className={styles.kicker}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25, duration: 0.6 }}
              >
                Thumbnail studio
              </motion.span>
              <h1 className={styles.big}>
                <motion.span
                  style={{ display: "block" }}
                  initial={{ y: "70%", opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  transition={{ delay: 0.15, duration: 0.85, ease: EASE }}
                >
                  Stop
                </motion.span>
                <motion.span
                  className={styles.bigAccent}
                  initial={{ y: "60%", opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  transition={{ delay: 0.3, duration: 0.85, ease: EASE }}
                >
                  the scroll
                </motion.span>
              </h1>
            </motion.div>
          ) : null}

          {phase === "orbit" ? (
            <motion.div
              key="orbit"
              className={styles.slab}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.08, filter: "blur(8px)" }}
              transition={{ duration: 0.6, ease: EASE }}
            >
              <span className={styles.meet}>Meet</span>
              <h2 className={styles.word}>
                Thumb<span>forge</span>
              </h2>
              <motion.span
                className={styles.orbitHint}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5, duration: 0.5 }}
              >
                Thumbnails made to be clicked
              </motion.span>
            </motion.div>
          ) : null}

          {phase === "stats" ? (
            <motion.div
              key="stats"
              className={styles.stats}
              initial={{ opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.55, ease: EASE }}
            >
              <h2 className={styles.statsTitle}>
                The work, <em>in numbers.</em>
              </h2>
              <div className={styles.statRow}>
                <div className={styles.stat}>
                  <span className={styles.statNum}>
                    <CountUp to={stats.done} suffix="+" />
                  </span>
                  <span className={styles.statLabel}>Thumbnails made</span>
                </div>
                <div className={styles.stat}>
                  <span className={styles.statNum}>
                    <CountUp to={stats.rating} decimals={1} />
                  </span>
                  <span className={styles.statLabel}>Client rating</span>
                </div>
                <div className={styles.stat}>
                  <span className={styles.statNum}>
                    <CountUp to={stats.ctr} decimals={1} suffix="%" />
                  </span>
                  <span className={styles.statLabel}>Avg CTR</span>
                </div>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <div className={styles.progress} aria-hidden="true">
        <span />
      </div>

      <div className={styles.curtain} aria-hidden="true">
        {Array.from({ length: PANELS }, (_, i) => (
          <motion.span
            key={i}
            className={styles.panel}
            initial={{ y: "0%" }}
            animate={lifted ? { y: "-101%" } : { y: "0%" }}
            transition={{ duration: 0.78, delay: lifted ? i * 0.055 : 0, ease: [0.76, 0, 0.24, 1] }}
          />
        ))}
      </div>
    </motion.div>
  );
}
