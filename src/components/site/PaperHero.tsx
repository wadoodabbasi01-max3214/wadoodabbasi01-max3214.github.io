"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { Variants } from "framer-motion";
import { ArrowUpRight, Play } from "lucide-react";
import type { Settings, WorkItem } from "@/lib/types";
import InkButton from "./InkButton";
import ink from "./ink.module.css";
import styles from "./paperHero.module.css";

type Props = {
  settings: Settings;
  strip: WorkItem[];
  counts: { work: number; proof: number; reveals: number };
  onOpen: (item: WorkItem) => void;
  paused?: boolean;
};

const wordVar: Variants = {
  hidden: { y: "115%", opacity: 0, rotateX: -58, filter: "blur(6px)", transformPerspective: 720 },
  show: {
    y: "0%",
    opacity: 1,
    rotateX: 0,
    filter: "blur(0px)",
    transformPerspective: 720,
    transition: { duration: 0.78, ease: [0.16, 1, 0.3, 1] },
  },
};

const headlineWrap: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.22 } },
};

function CountUp({ value, play, reduce }: { value: string; play: boolean; reduce: boolean }) {
  const match = value.match(/^([\d.]+)(.*)$/);
  const target = match ? parseFloat(match[1]) : 0;
  const suffix = match ? match[2] : "";
  const decimals = match && match[1].includes(".") ? 1 : 0;
  const [shown, setShown] = useState(reduce ? target : 0);

  useEffect(() => {
    if (reduce) {
      setShown(target);
      return;
    }
    if (!play) {
      setShown(0);
      return;
    }
    let raf = 0;
    let start = 0;
    const tick = (now: number) => {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / 1300);
      setShown(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    const timer = window.setTimeout(() => {
      raf = requestAnimationFrame(tick);
    }, 520);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [play, reduce, target]);

  return (
    <>
      {shown.toFixed(decimals)}
      {suffix}
    </>
  );
}

export default function PaperHero({ settings, strip, paused = false }: Props) {
  const reduce = useReducedMotion();
  const heroRef = useRef<HTMLElement>(null);
  const [broken, setBroken] = useState(false);
  const play = !paused;

  const name = settings.siteName || "Thumbforge";
  const showLogo = Boolean(settings.logo) && !broken;
  const chars = useMemo(() => Array.from(name), [name]);
  const headWords = useMemo(
    () => (settings.headline || "Thumbnails that").trim().split(/\s+/),
    [settings.headline],
  );
  const accentWords = useMemo(
    () => (settings.headlineAccent || "win the click.").trim().split(/\s+/),
    [settings.headlineAccent],
  );
  const headlineFull = `${headWords.join(" ")} ${accentWords.join(" ")}`;

  /* Pointer: eased 3D tilt of the type card + a warm glow that trails the cursor. */
  useEffect(() => {
    const el = heroRef.current;
    if (!el || reduce) return;
    let raf = 0;
    let last = 0;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let tgx = window.innerWidth / 2;
    let tgy = window.innerHeight * 0.32;
    let gx = tgx;
    let gy = tgy;

    const tick = (now: number) => {
      raf = 0;
      const dt = last ? Math.min(0.05, Math.max(0.001, (now - last) / 1000)) : 0.016;
      last = now;
      const k = 1 - Math.exp(-dt * 10);
      cx += (tx - cx) * k;
      cy += (ty - cy) * k;
      gx += (tgx - gx) * k;
      gy += (tgy - gy) * k;
      el.style.setProperty("--rx", `${(cy * -2.6).toFixed(2)}deg`);
      el.style.setProperty("--ry", `${(cx * 3.4).toFixed(2)}deg`);
      el.style.setProperty("--mx", `${(cx * -30).toFixed(1)}px`);
      el.style.setProperty("--my", `${(cy * -20).toFixed(1)}px`);
      el.style.setProperty("--gx", `${gx.toFixed(0)}px`);
      el.style.setProperty("--gy", `${gy.toFixed(0)}px`);
      const settled =
        Math.abs(tx - cx) < 0.0006 &&
        Math.abs(ty - cy) < 0.0006 &&
        Math.abs(tgx - gx) < 0.4 &&
        Math.abs(tgy - gy) < 0.4;
      if (settled) {
        cx = tx;
        cy = ty;
        gx = tgx;
        gy = tgy;
        last = 0;
      } else {
        raf = requestAnimationFrame(tick);
      }
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const rect = el.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / rect.width;
      const ny = (event.clientY - rect.top) / rect.height;
      tx = nx - 0.5;
      ty = ny - 0.5;
      tgx = event.clientX - rect.left;
      tgy = event.clientY - rect.top;
      wake();
    };
    el.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", onMove);
    };
  }, [reduce]);

  /* Scroll: strips drift apart, the stack lifts and fades like a printed card leaving the press. */
  useEffect(() => {
    const el = heroRef.current;
    if (!el || reduce) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = Math.min(window.scrollY, window.innerHeight * 1.2);
      const p = y / window.innerHeight;
      el.style.setProperty("--sy", `${(y * 0.14).toFixed(1)}px`);
      el.style.setProperty("--shift", `${(p * 46).toFixed(1)}px`);
      el.style.setProperty("--fade", `${Math.max(0, 1 - p * 1.15).toFixed(3)}`);
      el.style.setProperty("--lift", `${(p * -34).toFixed(1)}px`);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [reduce]);

  return (
    <section ref={heroRef} id="top" className={styles.hero} data-zone aria-label={`${name} — thumbnail design`}>
      <span className={styles.spot} aria-hidden="true" />
      <span className={styles.spotLight} aria-hidden="true" />
      <span className={styles.beam} aria-hidden="true" />
      <span className={styles.grain} aria-hidden="true" />

      {/* Frame of work: two drifting rails of real covers, tilted into depth. */}
      <div className={styles.stripZone} aria-hidden="true">
        <div className={`${styles.strip} ${styles.stripTop}`}>
          <div className={styles.track}>
            {[0, 1].map((copy) => (
              <div className={styles.set} key={copy}>
                {strip.slice(0, 14).map((item, i) =>
                  item.image ? (
                    <span className={styles.card} key={`${copy}-${i}`}>
                      <img src={item.image} alt="" loading="lazy" decoding="async" draggable={false} />
                    </span>
                  ) : null,
                )}
              </div>
            ))}
          </div>
        </div>
        <div className={`${styles.strip} ${styles.stripBottom}`}>
          <div className={`${styles.track} ${styles.trackRev}`}>
            {[0, 1].map((copy) => (
              <div className={styles.set} key={copy}>
                {strip
                  .slice(0, 14)
                  .reverse()
                  .map((item, i) =>
                    item.image ? (
                      <span className={styles.card} key={`${copy}-${i}`}>
                        <img src={item.image} alt="" loading="lazy" decoding="async" draggable={false} />
                      </span>
                    ) : null,
                  )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Proof slips, floating in the clear band between the rails. */}
      <div className={styles.scatter} aria-hidden="true">
        <div className={`${styles.statCard} ${styles.scCtr}`}>
          <span className={styles.statLabel}>CTR</span>
          <strong className={styles.statNum}>
            <CountUp value="9.4%" play={play} reduce={reduce === true} />
          </strong>
          <span className={styles.statDelta}>▲ 2.1 pts</span>
          <span className={styles.statSpark}>
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
        </div>
        <div className={`${styles.statCard} ${styles.scSubs}`}>
          <span className={styles.statLabel}>Subscribers</span>
          <strong className={styles.statNum}>
            <CountUp value="12.8K" play={play} reduce={reduce === true} />
          </strong>
          <span className={styles.statDelta}>▲ 940 this week</span>
          <span className={styles.statSpark}>
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
        </div>
        <div className={`${styles.statCard} ${styles.scViews}`}>
          <span className={styles.statLabel}>Views</span>
          <strong className={styles.statNum}>
            <CountUp value="2.4M" play={play} reduce={reduce === true} />
          </strong>
          <span className={styles.statDelta}>▲ 18% on last drop</span>
          <span className={styles.statSpark}>
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
        </div>
      </div>

      <div className={styles.inner}>
        <div className={styles.core}>
          <motion.span
            className={styles.kicker}
            initial={{ opacity: 0, y: 10 }}
            animate={play ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: reduce ? 0 : 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <span className={styles.kickerDot} aria-hidden="true" />
            {settings.eyebrow || "Thumbnail studio"}
          </motion.span>

          <div className={styles.brandRow}>
            <span className={styles.badge} aria-hidden="true">
              <span className={styles.badgeRing} />
              <span className={styles.badgeRingTwo} />
              <span className={styles.badgeDisc}>
                {showLogo ? (
                  <img
                    src={settings.logo}
                    alt=""
                    width={64}
                    height={64}
                    draggable={false}
                    onError={() => setBroken(true)}
                  />
                ) : (
                  <span className={styles.badgeInitial}>{name.slice(0, 1).toUpperCase()}</span>
                )}
              </span>
              <span className={styles.badgeGlint} />
            </span>

            <p className={styles.name} aria-label={name}>
              <span className={ink.srOnly}>{name}</span>
              <span className={styles.nameVis} aria-hidden="true">
                {chars.map((ch, i) => (
                  <span key={i} className={styles.nameMask}>
                    <motion.span
                      className={styles.nameChar}
                      initial={{ y: "118%", rotateX: -65, opacity: 0 }}
                      animate={
                        play
                          ? { y: "0%", rotateX: 0, opacity: 1 }
                          : { y: "118%", rotateX: -65, opacity: 0 }
                      }
                      transition={
                        reduce
                          ? { duration: 0 }
                          : { delay: 0.04 + i * 0.035, duration: 0.72, ease: [0.16, 1, 0.3, 1] }
                      }
                    >
                      {ch === " " ? "\u00A0" : ch}
                    </motion.span>
                  </span>
                ))}
              </span>
            </p>
          </div>

          <motion.h1
            className={styles.headline}
            initial="hidden"
            animate={play ? "show" : "hidden"}
            variants={headlineWrap}
          >
            <span className={ink.srOnly}>{headlineFull}</span>
            <span className={styles.headlineVis} aria-hidden="true">
              <span className={styles.headLine}>
                {headWords.map((word, i) => (
                  <span key={`h-${i}`} className={styles.wordMask}>
                    <motion.span className={styles.word} variants={wordVar}>
                      {word}
                    </motion.span>
                  </span>
                ))}
              </span>
              <span className={styles.accentLine}>
                <span className={styles.accentWords}>
                  {accentWords.map((word, i) => (
                    <span key={`a-${i}`} className={`${styles.wordMask} ${styles.accentMask}`}>
                      <motion.span className={`${styles.word} ${styles.accentWord}`} variants={wordVar}>
                        {word}
                      </motion.span>
                    </span>
                  ))}
                </span>
                <motion.svg
                  className={styles.swash}
                  viewBox="0 0 420 16"
                  preserveAspectRatio="none"
                  initial={{ opacity: 0 }}
                  animate={play ? { opacity: 1 } : { opacity: 0 }}
                >
                  <motion.path
                    d="M 4 10 C 36 2, 70 15, 104 9 S 172 2, 210 9 S 282 15, 316 8 S 384 4, 416 9"
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={play ? { pathLength: 1 } : { pathLength: 0 }}
                    transition={{ delay: reduce ? 0 : 0.78, duration: reduce ? 0 : 0.8, ease: "easeInOut" }}
                  />
                </motion.svg>
              </span>
            </span>
          </motion.h1>

          <motion.p
            className={styles.sub}
            initial={{ opacity: 0, y: 12 }}
            animate={play ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
            transition={{ delay: reduce ? 0 : 0.66, duration: reduce ? 0 : 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <span className={styles.subLead}>
              Delivery within 48 hours.
            </span>{" "}
            Thumbnails and titles designed to increase your CTR and maximize the performance of each video. No AI, no
            freelancers to manage, no hassle. We take care of everything.
          </motion.p>

          <motion.div
            className={styles.ctas}
            initial={{ opacity: 0, y: 16 }}
            animate={play ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
            transition={{ delay: reduce ? 0 : 0.54, duration: reduce ? 0 : 0.55, ease: [0.16, 1, 0.3, 1] }}
          >
            <InkButton href="#work" size="lg" variant="accent">
              {settings.ctaLabel || "See the portfolio"}
              <ArrowUpRight size={17} aria-hidden="true" />
            </InkButton>
            <InkButton href="#proof" size="lg" variant="ghost">
              {settings.ctaSecondary || "See the proof"}
              <Play size={15} aria-hidden="true" />
            </InkButton>
          </motion.div>

          <motion.span
            className={styles.scrollCue}
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={play ? { opacity: 1 } : { opacity: 0 }}
            transition={{ delay: reduce ? 0 : 0.95, duration: 0.5 }}
          >
            <i />
          </motion.span>
        </div>
      </div>
    </section>
  );
}
