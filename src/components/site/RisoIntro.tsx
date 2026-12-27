"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { INTRO_REPLAY_EVENT, announceIntroDone, introWillPlay, markIntroSeen } from "@/lib/intro";
import styles from "./risoIntro.module.css";

type Phase = "spiral" | "name" | "fly";

const AT: Record<Phase, number> = { spiral: 0, name: 1750, fly: 3250 };
const END = 4380;
const GHOSTS = 3;
const SPINS = 630;
const SPARKS = [
  { x: 16, y: 30, d: 0 },
  { x: 27, y: 18, d: 0.12 },
  { x: 76, y: 24, d: 0.06 },
  { x: 84, y: 46, d: 0.2 },
  { x: 22, y: 64, d: 0.16 },
  { x: 70, y: 72, d: 0.24 },
  { x: 40, y: 82, d: 0.1 },
  { x: 62, y: 12, d: 0.3 },
  { x: 12, y: 48, d: 0.34 },
  { x: 88, y: 66, d: 0.28 },
];
const EASE = [0.22, 1, 0.36, 1] as const;

type Target = { dx: number; dy: number; scale: number };

function measureTarget(): Target {
  const el = document.querySelector<HTMLElement>("[data-brand-logo]");
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const startSize = Math.min(260, Math.max(150, Math.min(vw, vh) * 0.3));
  if (!el) return { dx: 34 - vw / 2, dy: 34 - vh / 2, scale: 38 / startSize };
  const rect = el.getBoundingClientRect();
  const size = Math.max(28, rect.width || 38);
  return {
    dx: rect.left + rect.width / 2 - vw / 2,
    dy: rect.top + rect.height / 2 - vh / 2,
    scale: size / startSize,
  };
}

export default function RisoIntro({
  logo,
  siteName,
  enabled = true,
  onOpenChange,
}: {
  logo: string;
  siteName: string;
  enabled?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>("spiral");
  const [run, setRun] = useState(0);
  const [target, setTarget] = useState<Target>({ dx: 0, dy: 0, scale: 0.18 });
  const timers = useRef<number[]>([]);
  const ended = useRef(false);
  const finishing = useRef(false);
  const name = siteName || "Thumbforge";

  const clearTimers = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);

  const finish = useCallback(() => {
    if (finishing.current) return;
    finishing.current = true;
    clearTimers();
    markIntroSeen();
    announceIntroDone();
    setOpen(false);
  }, [clearTimers]);

  const start = useCallback(() => {
    clearTimers();
    finishing.current = false;
    ended.current = false;
    setPhase("spiral");
    setRun((r) => r + 1);
    setOpen(true);
    timers.current = [
      window.setTimeout(() => setPhase("name"), AT.name),
      window.setTimeout(() => {
        setTarget(measureTarget());
        setPhase("fly");
      }, AT.fly),
      window.setTimeout(() => {
        ended.current = true;
        finish();
      }, END + 260),
    ];
  }, [clearTimers, finish]);

  useEffect(() => {
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (enabled && introWillPlay()) start();
    const onReplay = () => start();
    window.addEventListener(INTRO_REPLAY_EVENT, onReplay);
    return () => {
      window.removeEventListener(INTRO_REPLAY_EVENT, onReplay);
      clearTimers();
    };
  }, [start, clearTimers, enabled]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKey);
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      html.style.overflow = prev;
    };
  }, [open, finish]);

  if (!open) return null;

  const flying = phase === "fly";
  const startSize = Math.min(260, Math.max(150, Math.min(window.innerWidth, window.innerHeight) * 0.3));

  return (
    <motion.div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label={`${name} welcome`}
      animate={flying ? { opacity: 0 } : { opacity: 1 }}
      transition={{ duration: 0.5, delay: flying ? 0.22 : 0, ease: "easeInOut" }}
      style={flying ? { pointerEvents: "none" } : undefined}
    >
      <span className={styles.aurora} aria-hidden="true" />

      <div className={styles.top}>
        <button type="button" className={styles.skip} onClick={finish} data-intro-skip>
          Skip
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>

      <div className={styles.stage} key={run}>
        {phase === "spiral" ? (
          <div className={styles.spiralScene} aria-hidden="true">
            <span className={styles.spiralFloor} />
            <span className={styles.spiralGlow} />
            <span className={styles.spiralRing} />
            <span className={styles.spiralRing2} />
            <span className={styles.spiralSwirl} />
            {SPARKS.map((p, i) => (
              <span
                key={`spark-${i}`}
                className={styles.spark}
                style={{ left: `${p.x}%`, top: `${p.y}%`, ["--d" as string]: `${p.d}s` } as CSSProperties}
              />
            ))}
            <div className={styles.spiralArm}>
              {Array.from({ length: GHOSTS }).map((_, i) => (
                <span
                  key={`ghost-${i}`}
                  className={styles.ghost}
                  style={{ ["--ghost" as string]: i + 1 } as CSSProperties}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logo} alt="" draggable={false} />
                </span>
              ))}
              <span className={styles.heroDisc}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={logo} alt="" draggable={false} />
                <span className={styles.discSheen} />
                <span className={styles.discRim} />
              </span>
            </div>
          </div>
        ) : null}

        {phase === "name" || phase === "fly" ? (
          <div className={styles.nameScene}>
            <span className={styles.nameGlow} aria-hidden="true" />
            <motion.div
              className={styles.nameDisc}
              initial={{ scale: 1.45, opacity: 0, filter: "blur(7px)" }}
              animate={
                flying
                  ? { scale: 0.82, opacity: 0, filter: "blur(5px)" }
                  : { scale: 1, opacity: 1, filter: "blur(0px)" }
              }
              transition={{ duration: flying ? 0.5 : 0.8, ease: EASE }}
              aria-hidden="true"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logo} alt="" draggable={false} />
              <span className={styles.discSheen} />
              <span className={styles.discRim} />
            </motion.div>
            <div className={`${styles.wordWrap}${flying ? ` ${styles.wordWrapOut}` : ""}`}>
              <motion.h1
                className={styles.word}
                initial={{ opacity: 0, y: 22, filter: "blur(7px)" }}
                animate={flying ? { opacity: 0, y: -14, filter: "blur(5px)" } : { opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: flying ? 0.36 : 0.7, delay: flying ? 0 : 0.12, ease: EASE }}
              >
                {name}
              </motion.h1>
              <span className={styles.wordReflect} aria-hidden="true">
                {name}
              </span>
              <span className={styles.wordSheen} aria-hidden="true" />
            </div>
          </div>
        ) : null}

        {flying ? (
          <motion.div
            className={styles.flyer}
            style={{ width: startSize, height: startSize, marginLeft: -startSize / 2, marginTop: -startSize / 2 }}
            initial={{ x: 0, y: 0, scale: 1, rotate: -8, filter: "blur(2px)" }}
            animate={{
              x: [0, target.dx * 0.82, target.dx],
              y: [0, target.dy * 0.4 - 46, target.dy],
              scale: [1, 0.72, target.scale],
              rotate: [-8, -18, 0],
              filter: ["blur(2px)", "blur(0.5px)", "blur(0px)"],
            }}
            transition={{
              duration: 0.95,
              times: [0, 0.55, 1],
              ease: [0.3, 0.06, 0.18, 1],
            }}
            onAnimationComplete={finish}
            aria-hidden="true"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} alt="" draggable={false} />
            <span className={styles.flySheen} />
          </motion.div>
        ) : null}
      </div>
    </motion.div>
  );
}

export const INTRO_TIMING = { AT, END, SPINS };
