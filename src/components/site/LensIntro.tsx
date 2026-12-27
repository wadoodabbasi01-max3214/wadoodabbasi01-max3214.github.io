"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { ChevronRight } from "lucide-react";
import { INTRO_REPLAY_EVENT, announceIntroDone, introWillPlay, markIntroSeen } from "@/lib/intro";
import styles from "./lensIntro.module.css";

const TOTAL_MS = 1900;
const HOLD_MS = 300;
const REDUCED_MS = 450;
const SKIP_MS = 280;
const SWIPE_PX = 56;

type Props = {
  logo?: string;
  siteName?: string;
  frames?: string[];
  enabled?: boolean;
  onOpenChange?: (open: boolean) => void;
};

function lensDiameter() {
  const vmin = Math.min(window.innerWidth, window.innerHeight);
  return Math.min(196, Math.max(140, vmin * 0.24));
}

export default function LensIntro({ logo, siteName = "Thumbforge", frames = [], enabled = true, onOpenChange }: Props) {
  const [open, setOpen] = useState(enabled);
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [run, setRun] = useState(0);
  const [vars, setVars] = useState<CSSProperties>({});
  const [broken, setBroken] = useState(false);
  const openRef = useRef(enabled);
  const lockedRef = useRef(false);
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

  const unlock = useCallback(() => {
    if (!lockedRef.current) return;
    lockedRef.current = false;
    document.documentElement.style.overflow = prevOverflow.current;
  }, []);

  const finish = useCallback(
    (seen: boolean) => {
      clearTimers();
      if (!openRef.current) return;
      openRef.current = false;
      setOpen(false);
      setReady(false);
      setLeaving(false);
      unlock();
      if (seen) markIntroSeen();
      announceIntroDone();
      onOpenRef.current?.(false);
    },
    [clearTimers, unlock],
  );

  const prepare = useCallback(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const target = document.querySelector<HTMLElement>("[data-brand-logo]");
    let dx = -vw * 0.42;
    let dy = -vh * 0.44;
    let s = 0.24;
    if (target) {
      const rect = target.getBoundingClientRect();
      if (rect.width > 0) {
        dx = rect.left + rect.width / 2 - vw / 2;
        dy = rect.top + rect.height / 2 - vh / 2;
        s = rect.width / lensDiameter();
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
    if (!lockedRef.current) {
      prevOverflow.current = document.documentElement.style.overflow;
      lockedRef.current = true;
    }
    document.documentElement.style.overflow = "hidden";
    openRef.current = true;
    onOpenRef.current?.(true);
    clearTimers();
    return reduce;
  }, [clearTimers]);

  const schedule = useCallback(
    (seen: boolean, reduce: boolean) => {
      seenRef.current = seen;
      if (reduce) {
        timer.current = window.setTimeout(() => finish(seen), REDUCED_MS);
        return;
      }
      leaveTimer.current = window.setTimeout(() => setLeaving(true), TOTAL_MS - SKIP_MS + HOLD_MS);
      timer.current = window.setTimeout(() => finish(seen), TOTAL_MS + HOLD_MS);
    },
    [finish],
  );

  const start = useCallback(
    (seen: boolean) => {
      if (!introWillPlay(enabled)) {
        if (seen) markIntroSeen();
        announceIntroDone();
        return;
      }
      const reduce = prepare();
      setLeaving(false);
      setReady(true);
      setRun((n) => n + 1);
      setOpen(true);
      schedule(seen, reduce);
    },
    [enabled, prepare, schedule],
  );

  const skip = useCallback(() => {
    if (!openRef.current) return;
    clearTimers();
    setLeaving(true);
    timer.current = window.setTimeout(() => finish(seenRef.current), SKIP_MS);
  }, [clearTimers, finish]);

  useEffect(() => {
    let raf1 = 0;
    let raf2 = 0;
    if (openRef.current) {
      if (!introWillPlay(enabled)) {
        openRef.current = false;
        setOpen(false);
        setReady(false);
        announceIntroDone();
        if (enabled) markIntroSeen();
        onOpenRef.current?.(false);
      } else {
        const reduce = prepare();
        raf1 = window.requestAnimationFrame(() => {
          raf2 = window.requestAnimationFrame(() => {
            setReady(true);
            schedule(true, reduce);
          });
        });
      }
    }
    const onReplay = () => start(false);
    window.addEventListener(INTRO_REPLAY_EVENT, onReplay);
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.removeEventListener(INTRO_REPLAY_EVENT, onReplay);
      clearTimers();
      unlock();
    };
  }, [clearTimers, enabled, prepare, schedule, start, unlock]);

  useEffect(() => {
    if (!open) return;
    let startX = 0;
    let startY = 0;
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      skip();
    };
    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!touch) return;
      startX = touch.clientX;
      startY = touch.clientY;
    };
    const onTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!touch) return;
      if (Math.hypot(touch.clientX - startX, touch.clientY - startY) > SWIPE_PX) skip();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", skip, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", skip);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, [open, skip]);

  if (!open) return null;

  const name = siteName || "Thumbforge";
  const showLogo = Boolean(logo) && !broken;
  const orbit = Array.from({ length: 12 }, (_, i) => (frames.length ? frames[i % frames.length] : ""));
  const chars = Array.from(name);

  return (
    <div
      key={run}
      className={`${styles.cover} introCover`}
      data-ready={ready ? "true" : "false"}
      data-leaving={leaving ? "true" : "false"}
      style={vars}
      role="dialog"
      aria-modal="true"
      aria-label="Opening"
      onClick={skip}
    >
      <div className={styles.stage} aria-hidden="true">
        <span className={styles.washA} />
        <span className={styles.washB} />
        <span className={styles.washC} />
        <span className={styles.grain} />
        <span className={styles.shutterFlash} />
      </div>

      <div className={styles.rig} aria-hidden="true">
        <div className={styles.orbit}>
          {orbit.map((src, i) =>
            src ? (
              <span
                key={i}
                className={styles.orbitItem}
                style={{ "--a": `${(i / orbit.length) * 360}deg`, "--i": i } as CSSProperties}
              >
                <img src={src} alt="" draggable={false} decoding="async" fetchPriority="low" />
              </span>
            ) : null,
          )}
        </div>

        <span className={styles.ringOuter} />
        <span className={styles.ringMid} />
        <span className={styles.ticks} />

        <div className={styles.lens}>
          <span className={styles.barrel} />
          <span className={styles.glass}>
            {showLogo ? (
              <img
                className={styles.photo}
                src={logo}
                alt=""
                draggable={false}
                decoding="async"
                fetchPriority="high"
                onError={() => setBroken(true)}
              />
            ) : (
              <span className={styles.initial}>{name.slice(0, 1).toUpperCase()}</span>
            )}
            <span className={styles.glassShine} />
            <span className={styles.glassEdge} />
          </span>

          <span className={styles.blades}>
            {Array.from({ length: 8 }, (_, i) => (
              <i key={i} style={{ "--i": i } as CSSProperties} />
            ))}
          </span>

          <span className={styles.ringSpin} />
          <span className={styles.flare} />
        </div>

        <span className={styles.nameBlock}>
          <span className={styles.name} aria-label={name}>
            {chars.map((ch, i) => (
              <span key={i} className={styles.nameMask}>
                <span className={styles.nameChar} style={{ "--i": i } as CSSProperties}>
                  {ch === " " ? "\u00A0" : ch}
                </span>
              </span>
            ))}
          </span>
          <span className={styles.rule} />
        </span>
      </div>

      <button
        type="button"
        className={styles.skip}
        onClick={(event) => {
          event.stopPropagation();
          skip();
        }}
      >
        Skip intro
        <ChevronRight size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
