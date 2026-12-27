"use client";

import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowDownRight } from "lucide-react";
import type { Settings, WorkItem } from "@/lib/types";
import { INTRO_DONE_EVENT, introWillPlay } from "@/lib/intro";
import forge from "./riso.module.css";
import styles from "./risoHero.module.css";
import RisoCarousel from "./RisoCarousel";
import PenParticles from "./PenParticles";
import GlossButton from "./GlossButton";
import ToolDock from "./ToolDock";

type Stats = { done: number; rating: string; ctr: string };

function useIntroGate(enabled: boolean) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!introWillPlay(enabled)) {
      setReady(true);
      return;
    }
    const done = () => setReady(true);
    window.addEventListener(INTRO_DONE_EVENT, done);
    const safety = window.setTimeout(done, 6200);
    return () => {
      window.removeEventListener(INTRO_DONE_EVENT, done);
      window.clearTimeout(safety);
    };
  }, [enabled]);
  return ready;
}

function Ribbon({ items, reverse = false }: { items: WorkItem[]; reverse?: boolean }) {
  const lane = [...items, ...items];
  return (
    <div className={`${styles.ribbonTrack} ${reverse ? styles.ribbonReverse : ""}`}>
      {lane.map((item, i) => (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img key={`${item.id}-${i}`} src={item.image} alt="" className={styles.ribbonImg} loading="lazy" draggable={false} />
      ))}
    </div>
  );
}

export default function RisoHero({
  settings,
  stats,
  showcase,
  onOpen,
}: {
  settings: Settings;
  stats: Stats;
  showcase: WorkItem[];
  onOpen?: (item: WorkItem) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const ready = useIntroGate(settings.intro !== false);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -60]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.2]);
  const reelY = useTransform(scrollYProgress, [0, 1], [0, -24]);

  const headlineWords = settings.headline.trim().split(/\s+/).filter(Boolean);
  const accentWords = settings.headlineAccent.trim().split(/\s+/).filter(Boolean);
  let wordIndex = 0;
  const nextDelay = () => 0.1 + wordIndex++ * 0.075;

  const onMove = (event: ReactPointerEvent<HTMLElement>) => {
    const el = event.currentTarget;
    const rect = el.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (event.clientY - rect.top) / Math.max(1, rect.height);
    el.style.setProperty("--hx", (nx - 0.5).toFixed(3));
    el.style.setProperty("--hy", (ny - 0.5).toFixed(3));
  };

  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--hx", "0");
    el.style.setProperty("--hy", "0");
  };

  const lane = showcase.slice(0, 10);

  return (
    <section ref={ref} id="top" data-zone className={styles.hero} onPointerMove={onMove} onPointerLeave={onLeave}>
      <span className={styles.spot} aria-hidden="true" />
      <span className={styles.glowA} aria-hidden="true" />
      <span className={styles.glowB} aria-hidden="true" />
      <span className={styles.glassWave} aria-hidden="true" />
      <span className={styles.glassOrbA} aria-hidden="true" />
      <span className={styles.glassOrbB} aria-hidden="true" />

      {lane.length ? (
        <div className={styles.ribbons} aria-hidden="true">
          <div className={styles.ribbonA}>
            <Ribbon items={lane} />
          </div>
          <div className={styles.ribbonB}>
            <Ribbon items={lane} reverse />
          </div>
        </div>
      ) : null}

      <div className={`${forge.container} ${styles.layout}`}>
        <motion.div className={styles.copy} style={reduce ? undefined : { y: copyY, opacity: copyOpacity }}>
          <div className={styles.mark}>
            <PenParticles />
            <span className={styles.kicker}>
              <span className={styles.badgeDot} aria-hidden="true" />
              {settings.eyebrow}
            </span>
          </div>

          <h1 className={styles.h1}>
            <span className={styles.line}>
              {headlineWords.map((word, i) => (
                <span key={`${word}-${i}`} className={styles.wordMask}>
                  <motion.span
                    className={styles.word}
                    initial={reduce ? false : { y: "112%" }}
                    animate={ready ? { y: "0%" } : { y: "112%" }}
                    transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1], delay: nextDelay() }}
                  >
                    {word}
                  </motion.span>
                  {i < headlineWords.length - 1 ? "\u00A0" : null}
                </span>
              ))}
            </span>
            <span className={`${styles.line} ${styles.lineAccent}`}>
              {accentWords.map((word, i) => (
                <span key={`${word}-${i}`} className={styles.wordMask}>
                  <motion.span
                    className={`${styles.word} ${styles.accentWord}`}
                    initial={reduce ? false : { y: "112%" }}
                    animate={ready ? { y: "0%" } : { y: "112%" }}
                    transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1], delay: nextDelay() }}
                  >
                    {word}
                  </motion.span>
                  {i < accentWords.length - 1 ? "\u00A0" : null}
                </span>
              ))}
              <svg className={styles.swash} viewBox="0 0 240 22" preserveAspectRatio="none" aria-hidden="true">
                <motion.path
                  d="M4 16 C 58 5, 150 4, 236 12"
                  fill="none"
                  stroke="#c9ff3f"
                  strokeWidth="5"
                  strokeLinecap="round"
                  initial={reduce ? { pathLength: 1 } : { pathLength: 0 }}
                  animate={ready ? { pathLength: 1 } : { pathLength: 0 }}
                  transition={{ duration: 0.6, delay: 0.75, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>
            </span>
          </h1>

          <div className={styles.actions}>
            <GlossButton href="#work" size="lg">
              {settings.ctaLabel || "See the portfolio"}
              <ArrowDownRight size={18} aria-hidden="true" />
            </GlossButton>
            <GlossButton href="#proof" size="lg" variant="glass">
              {settings.ctaSecondary || "See the proof"}
            </GlossButton>
          </div>

          <dl className={styles.ledger}>
            <div className={styles.ledgerItem}>
              <dt>Thumbnails</dt>
              <dd>{stats.done}+</dd>
            </div>
            <div className={styles.ledgerItem}>
              <dt>Rating</dt>
              <dd>
                {stats.rating}
                <em>★</em>
              </dd>
            </div>
            <div className={styles.ledgerItem}>
              <dt>Avg CTR</dt>
              <dd>{stats.ctr}</dd>
            </div>
          </dl>

          <ToolDock tools={settings.tools} />
        </motion.div>

        <motion.div
          className={styles.showcaseOuter}
          style={reduce ? undefined : { y: reelY }}
          initial={reduce ? false : { opacity: 0, y: 28 }}
          animate={ready ? { opacity: 1, y: 0 } : { opacity: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.24 }}
        >
          <div className={styles.showcase}>
            <span className={styles.reelGlow} aria-hidden="true" />
            <span className={styles.stageFrame} aria-hidden="true" />
            <RisoCarousel items={showcase} onOpen={onOpen} label="Featured thumbnails" />
          </div>
        </motion.div>
      </div>

    </section>
  );
}
