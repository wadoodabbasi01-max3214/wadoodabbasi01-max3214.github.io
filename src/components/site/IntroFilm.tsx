"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { ArrowRight } from "lucide-react";
import type { SiteSummary } from "@/lib/summary";
import { INTRO_KEY, INTRO_REPLAY_EVENT, announceIntroDone, introWillPlay, markIntroSeen } from "@/lib/intro";
import styles from "./intro.module.css";

type Phase = "gather" | "meet" | "stats" | "exit";

const MEET_AT = 1450;
const STATS_AT = 3150;
const EXIT_AT = 4750;
const EXIT_MS = 640;
const CARD_COUNT = 12;

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

function formatCount(value: number) {
  const rounded = Math.round(value);
  if (rounded >= 1000) return `${(rounded / 1000).toFixed(rounded % 1000 === 0 ? 0 : 1)}k+`;
  return `${rounded}`;
}

export default function IntroFilm({ images, summary }: { images: string[]; summary: SiteSummary }) {
  const [active, setActive] = useState(false);
  const [phase, setPhase] = useState<Phase>("gather");
  const [number, setNumber] = useState(0);
  const timers = useRef<number[]>([]);
  const doneRef = useRef(false);
  const rafRef = useRef(0);

  const cards = useMemo(() => {
    const pool = images.filter(Boolean);
    if (!pool.length) return [];
    return Array.from({ length: CARD_COUNT }, (_, i) => pool[i % pool.length]);
  }, [images]);

  const clearTimers = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    cancelAnimationFrame(rafRef.current);
  }, []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    clearTimers();
    markIntroSeen();
    announceIntroDone();
    setActive(false);
  }, [clearTimers]);

  const begin = useCallback(
    (fresh: boolean) => {
      if (fresh) {
        try {
          window.sessionStorage.removeItem(INTRO_KEY);
        } catch {
          /* storage unavailable */
        }
      }
      clearTimers();
      doneRef.current = false;
      setPhase("gather");
      setNumber(0);
      setActive(true);

      timers.current.push(window.setTimeout(() => setPhase("meet"), MEET_AT));
      timers.current.push(window.setTimeout(() => setPhase("stats"), STATS_AT));
      timers.current.push(
        window.setTimeout(() => {
          setPhase("exit");
          timers.current.push(window.setTimeout(finish, EXIT_MS));
        }, EXIT_AT),
      );
    },
    [clearTimers, finish],
  );

  const skip = useCallback(() => {
    if (doneRef.current || phase === "exit") return;
    clearTimers();
    setPhase("exit");
    window.setTimeout(finish, 460);
  }, [clearTimers, finish, phase]);

  useIsoLayoutEffect(() => {
    if (introWillPlay()) {
      begin(false);
    } else {
      announceIntroDone();
    }
    return clearTimers;
  }, [begin, clearTimers]);

  useEffect(() => {
    const onReplay = () => begin(true);
    window.addEventListener(INTRO_REPLAY_EVENT, onReplay);
    return () => window.removeEventListener(INTRO_REPLAY_EVENT, onReplay);
  }, [begin]);

  useEffect(() => {
    if (phase !== "stats" || !active) return;
    const start = performance.now();
    const duration = 1100;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setNumber(eased);
      if (p < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [phase, active]);

  useEffect(() => {
    if (!active) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") skip();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [active, skip]);

  if (!active) return null;

  const done = Math.round(summary.done * number);
  const rating = (summary.rating * number).toFixed(1);
  const ctr = (summary.ctr * number).toFixed(1);

  return (
    <div className={styles.overlay} data-phase={phase} data-exit={phase === "exit" ? "true" : "false"} role="dialog" aria-modal="true" aria-label="Welcome to Thumbforge">
      <div className={`${styles.curtain} ${styles.curtainTop}`} />
      <div className={`${styles.curtain} ${styles.curtainBottom}`} />

      <div className={styles.orbA} aria-hidden="true" />
      <div className={styles.orbB} aria-hidden="true" />
      <div className={styles.orbC} aria-hidden="true" />

      <div className={styles.stage} aria-hidden="true">
        <div className={styles.camera}>
          <div className={styles.ring}>
            {cards.map((src, i) => {
              const angle = (360 / cards.length) * i;
              const dx = Math.cos((i / cards.length) * Math.PI * 2) * 58;
              const dy = Math.sin((i / cards.length) * Math.PI * 2) * 44;
              return (
                <div
                  key={`${src}-${i}`}
                  className={styles.slot}
                  style={
                    {
                      "--a": `${angle}deg`,
                      "--dx": `${dx}vw`,
                      "--dy": `${dy}vh`,
                      "--rot": `${(i % 2 ? 1 : -1) * (6 + (i % 4) * 3)}deg`,
                      "--i": i,
                    } as CSSProperties
                  }
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" draggable={false} />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className={styles.copy}>
        <div className={`${styles.block} ${styles.blockOne}`}>
          <p className={styles.kicker}>Thumbnails made to be clicked</p>
          <h1 className={styles.lineOne}>
            <span>Stop</span> <span>the</span> <span>scroll.</span>
          </h1>
        </div>

        <div className={`${styles.block} ${styles.blockTwo}`}>
          <p className={styles.meetKicker}>Meet</p>
          <p className={styles.meetName}>Thumbforge</p>
        </div>

        <div className={`${styles.block} ${styles.blockThree}`}>
          <dl className={styles.stats}>
            <div>
              <dd>{formatCount(done)}</dd>
              <dt>Thumbnails done</dt>
            </div>
            <div>
              <dd>{rating}</dd>
              <dt>Client rating</dt>
            </div>
            <div>
              <dd>{ctr}%</dd>
              <dt>Avg CTR</dt>
            </div>
          </dl>
        </div>
      </div>

      <button type="button" className={styles.skip} onClick={skip} data-intro-skip>
        Skip intro
        <ArrowRight size={15} aria-hidden="true" />
      </button>
    </div>
  );
}
