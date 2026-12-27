"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { ChevronRight } from "lucide-react";
import { INTRO_REPLAY_EVENT, announceIntroDone, introWillPlay, markIntroSeen } from "@/lib/intro";
import styles from "./paperIntro.module.css";

const TOTAL_MS = 3800;
const REDUCED_MS = 800;
const SKIP_MS = 380;
const BADGE_SIZE = 56;
const RAIL_SLOTS = 7;

type Props = {
  logo?: string;
  siteName?: string;
  frames?: string[];
  enabled?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export default function PaperIntro({ logo, siteName = "Thumbforge", frames = [], enabled = true, onOpenChange }: Props) {
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [run, setRun] = useState(0);
  const [vars, setVars] = useState<CSSProperties>({});
  const [broken, setBroken] = useState(false);
  const openRef = useRef(false);
  const seenRef = useRef(true);
  const timer = useRef<number | null>(null);
  const leaveTimer = useRef<number | null>(null);
  const prevOverflow = useRef("");
  const onOpenRef = useRef(onOpenChange);
  onOpenRef.current = onOpenChange;

  const clearTimers = useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
    if (leaveTimer.current !== null) {
      window.clearTimeout(leaveTimer.current);
      leaveTimer.current = null;
    }
  }, []);

  const finish = useCallback(
    (seen: boolean) => {
      clearTimers();
      if (!openRef.current) return;
      openRef.current = false;
      setOpen(false);
      setLeaving(false);
      document.documentElement.style.overflow = prevOverflow.current;
      if (seen) markIntroSeen();
      announceIntroDone();
      onOpenRef.current?.(false);
    },
    [clearTimers],
  );

  const start = useCallback(
    (seen: boolean) => {
      if (!introWillPlay(enabled)) {
        if (seen) markIntroSeen();
        announceIntroDone();
        return;
      }
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const target = document.querySelector<HTMLElement>("[data-brand-logo]");
      let dx = 0;
      let dy = 0;
      let s = 0.72;
      if (target) {
        const rect = target.getBoundingClientRect();
        if (rect.width > 0) {
          dx = rect.left + rect.width / 2 - vw / 2;
          dy = rect.top + rect.height / 2 - vh / 2;
          s = rect.width / BADGE_SIZE;
        }
      }
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setVars(
        {
          "--dx": `${dx.toFixed(1)}px`,
          "--dy": `${dy.toFixed(1)}px`,
          "--s": s.toFixed(3),
          "--total": `${(TOTAL_MS - SKIP_MS) / 1000}s`,
        } as CSSProperties,
      );
      setLeaving(false);
      setRun((n) => n + 1);
      seenRef.current = seen;
      openRef.current = true;
      setOpen(true);
      prevOverflow.current = document.documentElement.style.overflow;
      document.documentElement.style.overflow = "hidden";
      onOpenRef.current?.(true);
      clearTimers();
      if (reduce) {
        timer.current = window.setTimeout(() => finish(seen), REDUCED_MS);
        return;
      }
      leaveTimer.current = window.setTimeout(() => setLeaving(true), TOTAL_MS - SKIP_MS);
      timer.current = window.setTimeout(() => finish(seen), TOTAL_MS);
    },
    [clearTimers, enabled, finish],
  );

  const skip = useCallback(() => {
    if (!openRef.current) return;
    clearTimers();
    setLeaving(true);
    timer.current = window.setTimeout(() => finish(seenRef.current), SKIP_MS);
  }, [clearTimers, finish]);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => start(true));
    const onReplay = () => start(false);
    window.addEventListener(INTRO_REPLAY_EVENT, onReplay);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener(INTRO_REPLAY_EVENT, onReplay);
      if (openRef.current) {
        openRef.current = false;
        document.documentElement.style.overflow = prevOverflow.current;
        onOpenRef.current?.(false);
      }
      if (timer.current !== null) window.clearTimeout(timer.current);
      if (leaveTimer.current !== null) window.clearTimeout(leaveTimer.current);
    };
  }, [start]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") skip();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, skip]);

  if (!open) return null;

  const name = siteName || "Thumbforge";
  const showLogo = Boolean(logo) && !broken;
  const ring = Array.from({ length: 12 }, (_, i) =>
    frames.length ? frames[i % frames.length] : `fallback-${i}`,
  );
  const blades = Array.from({ length: 7 }, (_, i) => i);

  return (
    <div
      className={styles.cover}
      data-leaving={leaving ? "true" : "false"}
      style={vars}
      role="dialog"
      aria-label="Opening title"
      aria-modal="true"
    >
      <span className={styles.apBackdrop} aria-hidden="true" />
      <span className={styles.apBeam} aria-hidden="true" />

      <div className={styles.apRing} aria-hidden="true">
        <span className={styles.apRingTrack}>
          {ring.map((src, i) =>
            src.startsWith("fallback-") ? (
              <span className={styles.apOrbitBlank} key={i} style={{ "--i": i } as CSSProperties} />
            ) : (
              <span className={styles.apOrbit} key={i} style={{ "--i": i } as CSSProperties}>
                <img src={src} alt="" draggable={false} />
              </span>
            ),
          )}
        </span>
      </div>

      <div className={styles.apStage} key={run} role="img" aria-label={`${name} opening`}>
        <div className={styles.apIris}>
          <span className={styles.apHalo} aria-hidden="true" />
          <span className={styles.apRingLine} aria-hidden="true" />
          <span className={styles.apLens}>
            {showLogo ? (
              <img src={logo} alt="" onError={() => setBroken(true)} draggable={false} />
            ) : (
              <em>{name.slice(0, 1).toUpperCase()}</em>
            )}
          </span>
          {blades.map((b) => (
            <span
              key={b}
              className={styles.apBlade}
              style={{ "--b": b } as CSSProperties}
              aria-hidden="true"
            />
          ))}
        </div>

        <div className={styles.apTitle} aria-hidden="true">
          {name.split("").map((ch, i) => (
            <span key={i} className={styles.apLetter} style={{ "--i": i } as CSSProperties}>
              {ch === " " ? "\u00A0" : ch}
            </span>
          ))}
        </div>
        <span className={styles.apRule} aria-hidden="true" />
      </div>

      <span className={styles.grain} aria-hidden="true" />

      <div className={styles.progress} aria-hidden="true">
        <span className={styles.progressFill} />
      </div>

      <button type="button" className={styles.skip} onClick={skip}>
        Skip
        <ChevronRight size={15} aria-hidden="true" />
      </button>

      <span className={`${styles.shutter} ${styles.shutterTop}`} aria-hidden="true" />
      <span className={`${styles.shutter} ${styles.shutterBottom}`} aria-hidden="true" />
    </div>
  );
}
