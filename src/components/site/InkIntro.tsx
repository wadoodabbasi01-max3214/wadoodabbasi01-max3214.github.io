"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { ChevronRight } from "lucide-react";
import { INTRO_KEY, INTRO_REPLAY_EVENT, announceIntroDone, introWillPlay, markIntroSeen } from "@/lib/intro";
import styles from "./inkIntro.module.css";

const TOTAL_MS = 3160;
const SKIP_MS = 170;

type Vars = CSSProperties & { "--dx": string; "--dy": string; "--s": string };

export default function InkIntro({
  logo,
  siteName,
  frames = [],
  enabled = true,
  onOpenChange,
}: {
  logo?: string;
  siteName: string;
  frames?: string[];
  enabled?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const [run, setRun] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [broken, setBroken] = useState(false);
  const [vars, setVars] = useState<Vars>({ "--dx": "0px", "--dy": "0px", "--s": "1" });

  const timer = useRef<number | null>(null);
  const openRef = useRef(false);
  const seenRef = useRef(true);
  const prevOverflow = useRef("");
  const onOpenRef = useRef(onOpenChange);
  onOpenRef.current = onOpenChange;

  const clearTimer = useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  const finish = useCallback(
    (seen: boolean) => {
      clearTimer();
      if (!openRef.current) return;
      openRef.current = false;
      setOpen(false);
      setLeaving(false);
      document.documentElement.style.overflow = prevOverflow.current;
      if (seen) markIntroSeen();
      announceIntroDone();
      onOpenRef.current?.(false);
    },
    [clearTimer],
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
      const disc = Math.min(Math.max(Math.min(vw, vh) * 0.2, 96), 150);
      const target = document.querySelector<HTMLElement>("[data-brand-logo]");
      let dx = 0;
      let dy = 0;
      let s = 1;
      if (target) {
        const rect = target.getBoundingClientRect();
        if (rect.width > 0) {
          dx = rect.left + rect.width / 2 - vw / 2;
          dy = rect.top + rect.height / 2 - vh / 2;
          s = rect.width / disc;
        }
      }
      setVars({ "--dx": `${dx.toFixed(1)}px`, "--dy": `${dy.toFixed(1)}px`, "--s": s.toFixed(3) });
      setLeaving(false);
      setRun((n) => n + 1);
      seenRef.current = seen;
      openRef.current = true;
      setOpen(true);
      prevOverflow.current = document.documentElement.style.overflow;
      document.documentElement.style.overflow = "hidden";
      onOpenRef.current?.(true);
      clearTimer();
      timer.current = window.setTimeout(() => finish(seen), TOTAL_MS);
    },
    [clearTimer, enabled, finish],
  );

  const skip = useCallback(() => {
    if (!openRef.current || leaving) return;
    clearTimer();
    setLeaving(true);
    timer.current = window.setTimeout(() => finish(seenRef.current), SKIP_MS);
  }, [clearTimer, finish, leaving]);

  useEffect(() => {
    let seen = false;
    try {
      seen = window.sessionStorage.getItem(INTRO_KEY) === "1";
    } catch {
      seen = false;
    }
    let raf = 0;
    if (seen) {
      announceIntroDone();
    } else {
      raf = window.requestAnimationFrame(() => start(true));
    }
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

  const name = (siteName || "Thumbforge").trim();
  const letters = Array.from(name);
  const showFrames = frames.filter(Boolean).slice(0, 6);

  const disc = logo && !broken ? (
    <img src={logo} alt="" draggable={false} onError={() => setBroken(true)} />
  ) : (
    <span className={styles.initial} aria-hidden="true">
      {name.slice(0, 1).toUpperCase()}
    </span>
  );

  return (
    <div
      key={run}
      className={`${styles.overlay} ${leaving ? styles.skipping : ""}`}
      style={vars}
      role="dialog"
      aria-modal="true"
      aria-label={`${siteName} welcome`}
    >
      <div className={styles.stage} aria-hidden="true">
        <span className={styles.leakA} />
        <span className={styles.leakB} />
        <span className={styles.barTop} />
        <span className={styles.barBot} />

        {showFrames.length ? (
          <div className={styles.reel}>
            <div className={styles.reelTrack}>
              {[...showFrames, ...showFrames].map((src, i) => (
                <span key={i} className={styles.frame}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" draggable={false} />
                </span>
              ))}
            </div>
          </div>
        ) : null}

        <div className={styles.leader}>
          <span className={styles.leaderRing} />
          <span className={styles.leaderRing2} />
          <span className={styles.leaderCross} />
          <span className={styles.sweep} />
          <span className={`${styles.count} ${styles.c3}`}>3</span>
          <span className={`${styles.count} ${styles.c2}`}>2</span>
          <span className={`${styles.count} ${styles.c1}`}>1</span>
        </div>

        <span className={styles.ring} />
        <span className={styles.ghost}>{disc}</span>
        <span className={`${styles.ghost} ${styles.g2}`}>{disc}</span>
        <span className={`${styles.ghost} ${styles.g3}`}>{disc}</span>
        <span className={styles.flyer}>{disc}</span>

        <div className={styles.brand}>
          <div className={styles.brandInner}>
            <span className={styles.kicker}>Thumbnail craft</span>
            <span className={styles.word}>
              {letters.map((ch, i) => (
                <span key={i} className={styles.letter} style={{ "--i": i } as CSSProperties}>
                  {ch}
                </span>
              ))}
              <i className={styles.dot}>.</i>
            </span>
            <span className={styles.sub}>Scene 01 — roll film</span>
          </div>
        </div>

        <span className={styles.shutter} />
      </div>
      <button type="button" className={styles.skip} onClick={skip}>
        Skip
        <ChevronRight size={15} aria-hidden="true" />
      </button>
    </div>
  );
}
