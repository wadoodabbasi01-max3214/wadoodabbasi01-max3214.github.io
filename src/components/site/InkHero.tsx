"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, FocusEvent, PointerEvent as ReactPointerEvent } from "react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import type { Settings, WorkItem } from "@/lib/types";
import InkButton from "./InkButton";
import PenParticles from "./PenParticles";
import ToolDock from "./ToolDock";
import ink from "./ink.module.css";
import styles from "./inkHero.module.css";

const splitWords = (value: string) => value.trim().split(/\s+/).filter(Boolean);
const EMBERS = [7, 16, 27, 38, 49, 61, 72, 83, 91];
const SHOT_MS = 2600;

function Ribbon({
  items,
  onOpen,
  paused,
  reduce,
  variant,
  activeRef,
}: {
  items: WorkItem[];
  onOpen?: (item: WorkItem) => void;
  paused: boolean;
  reduce: boolean;
  variant: "main" | "back";
  activeRef: { current: number };
}) {
  const isBack = variant === "back";
  const speed = isBack ? 18 : 32;
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const setRef = useRef<HTMLDivElement>(null);
  const suppressClick = useRef(false);
  const [dragging, setDragging] = useState(false);
  const state = useRef({
    x: isBack ? 640 : 0,
    setW: 0,
    vel: 0,
    glide: 0,
    drag: false,
    lastX: 0,
    lastT: 0,
    moved: 0,
    captured: false,
    hovered: false,
    onScreen: true,
  });

  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    const set = setRef.current;
    if (!viewport || !track || !set || items.length === 0) return;

    const measure = () => {
      state.current.setW = set.offsetWidth;
    };
    measure();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(measure);
      ro.observe(set);
    }

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        (entries) => {
          state.current.onScreen = entries[0]?.isIntersecting ?? true;
        },
        { threshold: 0.01 },
      );
      io.observe(viewport);
    }

    let raf = 0;
    let last = performance.now();
    let lastPos = NaN;
    const tick = (now: number) => {
      const dt = Math.min(48, Math.max(0, now - last)) / 1000;
      last = now;
      const s = state.current;
      if (s.setW > 0 && s.onScreen && !paused) {
        if (!s.drag) {
          if (Math.abs(s.vel) > 36) {
            s.x -= s.vel * dt;
            s.vel *= Math.exp(-dt * 2.6);
          } else {
            s.vel = 0;
            const awake = !reduce && !s.hovered && now - activeRef.current < 320;
            s.glide += ((awake ? 1 : 0) - s.glide) * Math.min(1, dt * 11);
            if (s.glide < 0.004) s.glide = 0;
            if (s.glide > 0) s.x += (isBack ? -speed : speed) * s.glide * dt;
          }
        }
        s.x = ((s.x % s.setW) + s.setW) % s.setW;
        const shift = reduce ? 0 : window.scrollY * (isBack ? -0.12 : 0.2);
        const pos = -(s.x + shift);
        if (Math.abs(pos - lastPos) > 0.05) {
          lastPos = pos;
          track.style.transform = `translate3d(${pos.toFixed(2)}px, 0, 0)`;
        }
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(raf);
      ro?.disconnect();
      io?.disconnect();
    };
  }, [paused, reduce, items.length, isBack, speed, activeRef]);

  const onPointerDown = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const s = state.current;
    s.drag = true;
    s.vel = 0;
    s.lastX = event.clientX;
    s.lastT = performance.now();
    s.moved = 0;
    s.captured = false;
    suppressClick.current = false;
    setDragging(true);
  }, []);

  const onPointerMove = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const s = state.current;
    if (!s.drag) return;
    const now = performance.now();
    const dx = event.clientX - s.lastX;
    const dt = Math.max(1, now - s.lastT) / 1000;
    s.lastX = event.clientX;
    s.lastT = now;
    s.x -= dx;
    s.moved += Math.abs(dx);
    s.vel = 0.8 * (dx / dt) + 0.2 * s.vel;
    if (!s.captured && s.moved > 6) {
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
        s.captured = true;
      } catch {
        /* capture is optional */
      }
    }
  }, []);

  const endDrag = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const s = state.current;
    if (!s.drag) return;
    s.drag = false;
    if (performance.now() - s.lastT > 90) s.vel = 0;
    suppressClick.current = s.moved > 8;
    if (s.captured) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        /* capture may already be released */
      }
    }
    s.captured = false;
    setDragging(false);
  }, []);

  const onClickCapture = useCallback((event: ReactPointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>) => {
    if (!suppressClick.current) return;
    suppressClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  }, []);

  const onFrameFocus = useCallback((event: FocusEvent<HTMLButtonElement>) => {
    const s = state.current;
    const viewport = viewportRef.current;
    if (!viewport || s.setW <= 0) return;
    const el = event.currentTarget;
    const left = el.offsetLeft;
    const width = el.offsetWidth;
    const vw = viewport.clientWidth;
    if (left < s.x + 24) s.x = left - 24;
    else if (left + width > s.x + vw - 24) s.x = left + width - vw + 24;
    s.vel = 0;
  }, []);

  if (isBack) {
    return (
      <div className={`${styles.viewport} ${styles.viewportBack}`} aria-hidden="true">
        <div className={styles.tiltBack}>
          <div ref={trackRef} className={styles.track}>
            {[0, 1].map((copy) => (
              <div key={copy} className={styles.set} ref={copy === 0 ? setRef : undefined}>
                {items.map((item) => (
                  <span key={`${copy}-${item.id}`} className={styles.frame}>
                    <span className={styles.frameInner}>
                      <img src={item.image} alt="" width={480} height={270} loading="lazy" decoding="async" draggable={false} />
                    </span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={viewportRef}
      className={`${styles.viewport} ${styles.viewportMain} ${dragging ? styles.dragging : ""}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") state.current.hovered = true;
      }}
      onPointerLeave={() => {
        state.current.hovered = false;
      }}
      onClickCapture={onClickCapture}
    >
      <div className={styles.tilt}>
        <div ref={trackRef} className={styles.track}>
          <div ref={setRef} className={styles.set}>
            {items.map((item, i) => (
              <button
                key={`a-${item.id}`}
                type="button"
                className={styles.frame}
                onClick={() => onOpen?.(item)}
                onFocus={onFrameFocus}
                aria-label={`Open ${item.title}`}
              >
                <span className={styles.frameInner}>
                  <img
                    src={item.image}
                    alt=""
                    width={480}
                    height={270}
                    loading={i < 5 ? "eager" : "lazy"}
                    decoding="async"
                    draggable={false}
                  />
                  <span className={styles.frameSheen} aria-hidden="true" />
                </span>
              </button>
            ))}
          </div>
          <div className={styles.set} aria-hidden="true">
            {items.map((item) => (
              <span key={`b-${item.id}`} className={styles.frame}>
                <span className={styles.frameInner}>
                  <img src={item.image} alt="" width={480} height={270} loading="lazy" decoding="async" draggable={false} />
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function InkHero({
  settings,
  strip,
  onOpen,
  paused = false,
}: {
  settings: Settings;
  strip: WorkItem[];
  onOpen: (item: WorkItem) => void;
  paused?: boolean;
}) {
  const reduce = Boolean(useReducedMotion());
  const heroRef = useRef<HTMLElement>(null);
  const heroActive = useRef(0);
  const [ready, setReady] = useState(false);
  const [shot, setShot] = useState(0);
  const stripItems = strip.length ? strip : [];
  const shots = useMemo(() => stripItems.slice(0, 7), [stripItems]);
  const current = shots.length ? shots[shot % shots.length] : null;

  useEffect(() => {
    if (paused) {
      setReady(false);
      return;
    }
    const timer = window.setTimeout(() => setReady(true), 110);
    return () => window.clearTimeout(timer);
  }, [paused]);

  useEffect(() => {
    if (paused || reduce || shots.length < 2) return;
    const id = window.setInterval(() => setShot((n) => (n + 1) % shots.length), SHOT_MS);
    return () => window.clearInterval(id);
  }, [paused, reduce, shots.length]);

  useEffect(() => {
    const el = heroRef.current;
    if (!el || reduce) return;
    const set = (nx: number, ny: number, mx: number, my: number) => {
      el.style.setProperty("--nx", nx.toFixed(3));
      el.style.setProperty("--ny", ny.toFixed(3));
      el.style.setProperty("--mx", `${mx.toFixed(1)}%`);
      el.style.setProperty("--my", `${my.toFixed(1)}%`);
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const rect = el.getBoundingClientRect();
      if (event.clientY < rect.top || event.clientY > rect.bottom) return;
      const px = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      const py = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      set(px * 2 - 1, py * 2 - 1, px * 100, py * 100);
    };
    const onLeave = () => set(0, 0, 50, 50);
    window.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [reduce]);

  if (stripItems.length === 0) return null;

  const headlineWords = splitWords(settings.headline);
  const accentWords = splitWords(settings.headlineAccent);
  const ease = [0.16, 1, 0.3, 1] as const;

  const wordMotion = (index: number) => ({
    initial: false as const,
    animate: ready ? { y: "0%", rotateX: 0, opacity: 1 } : { y: "116%", rotateX: -62, opacity: 0 },
    transition: reduce ? { duration: 0 } : { duration: 0.9, delay: 0.04 + index * 0.07, ease },
  });

  return (
    <section
      ref={heroRef}
      className={styles.hero}
      id="top"
      aria-labelledby="ink-title"
      onPointerMove={(event) => {
        if (event.pointerType === "mouse") heroActive.current = performance.now();
      }}
      onPointerLeave={() => {
        heroActive.current = 0;
      }}
    >
      <div className={styles.stage} aria-hidden="true">
        <span className={styles.spot} />
        <span className={`${styles.orb} ${styles.orbA}`} />
        <span className={`${styles.orb} ${styles.orbB}`} />
        <span className={styles.beam} />
        <div className={styles.lights}>
          <span className={`${styles.light} ${styles.lightA}`} />
          <span className={`${styles.light} ${styles.lightB}`} />
          <span className={`${styles.light} ${styles.lightC}`} />
        </div>
        {EMBERS.map((left, i) => (
          <span
            key={left}
            className={styles.ember}
            style={
              {
                "--x": `${left}%`,
                "--d": `${i * 1.7}s`,
                "--t": `${9 + (i % 4) * 2.4}s`,
                "--s": `${2 + (i % 3)}px`,
              } as CSSProperties
            }
          />
        ))}
      </div>

      <div className={`${ink.container} ${styles.grid}`}>
        <div className={styles.copy}>
          <motion.p
            className={ink.eyebrow}
            initial={false}
            animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
            transition={reduce ? { duration: 0 } : { duration: 0.6, ease }}
          >
            <span className={ink.eyebrowNo}>01</span>
            {settings.eyebrow}
          </motion.p>

          <h1
            id="ink-title"
            className={`${ink.display} ${styles.title}`}
            aria-label={`${settings.headline} ${settings.headlineAccent}`}
          >
            <span className={styles.line} aria-hidden="true">
              {headlineWords.map((word, i) => (
                <span key={`${word}-${i}`} className={styles.piece}>
                  <span className={styles.wordWrap}>
                    <motion.span className={styles.word} {...wordMotion(i)}>
                      {word}
                    </motion.span>
                  </span>
                  {i < headlineWords.length - 1 ? " " : null}
                </span>
              ))}
            </span>
            <span className={`${styles.line} ${styles.lineAccent}`} aria-hidden="true">
              {accentWords.map((word, i) => (
                <span key={`${word}-${i}`} className={styles.piece}>
                  <span className={styles.wordWrap}>
                    <motion.span
                      className={`${styles.word} ${styles.accentWord}`}
                      {...wordMotion(headlineWords.length + i)}
                    >
                      {word}
                    </motion.span>
                  </span>
                  {i < accentWords.length - 1 ? " " : null}
                </span>
              ))}
              <svg className={styles.underline} viewBox="0 0 420 26" preserveAspectRatio="none" aria-hidden="true">
                <motion.path
                  d="M5 17 C 96 5, 256 3, 415 12"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: ready ? 1 : 0 }}
                  transition={reduce ? { duration: 0 } : { duration: 0.95, delay: 0.55, ease }}
                />
                <motion.path
                  d="M52 23 C 152 14, 282 12, 386 19"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: ready ? 1 : 0 }}
                  transition={reduce ? { duration: 0 } : { duration: 0.9, delay: 0.68, ease }}
                />
              </svg>
            </span>
          </h1>

          <motion.div
            className={styles.actions}
            initial={false}
            animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
            transition={reduce ? { duration: 0 } : { duration: 0.7, delay: 0.36, ease }}
          >
            <InkButton href="#work" size="lg">
              {settings.ctaLabel}
              <ArrowUpRight size={17} aria-hidden="true" />
            </InkButton>
            <InkButton href="#proof" size="lg" variant="ghost">
              See the proof
            </InkButton>
          </motion.div>

          <motion.div
            className={styles.cue}
            initial={false}
            animate={ready ? { opacity: 1 } : { opacity: 0 }}
            transition={reduce ? { duration: 0 } : { duration: 0.6, delay: 0.7 }}
          >
            <span className={styles.cueIcon} aria-hidden="true">
              <ArrowDown size={15} />
            </span>
            <span>{settings.body}</span>
          </motion.div>
        </div>

        <motion.aside
          className={styles.side}
          aria-label="Craft and tools"
          initial={false}
          animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
          transition={reduce ? { duration: 0 } : { duration: 0.8, delay: 0.26, ease }}
        >
          {current ? (
            <div className={styles.reelPanel}>
              <div className={styles.reelTop}>
                <span className={styles.rec}>
                  <span className={styles.recDot} aria-hidden="true" />
                  Now playing
                </span>
                <span className={styles.reelCount} aria-hidden="true">
                  {String(shot + 1).padStart(2, "0")} / {String(shots.length).padStart(2, "0")}
                </span>
              </div>
              <button
                type="button"
                className={styles.reelFrame}
                onClick={() => onOpen(current)}
                aria-label={`Open ${current.title}`}
              >
                <span key={current.id} className={styles.shot}>
                  <img
                    src={current.image}
                    alt=""
                    width={640}
                    height={360}
                    loading="eager"
                    decoding="async"
                    draggable={false}
                  />
                </span>
                <span className={styles.reelScrim} aria-hidden="true" />
                <span className={styles.reelBadge}>
                  <span>{current.title}</span>
                  <ArrowUpRight size={16} aria-hidden="true" />
                </span>
              </button>
              <div className={styles.reelBar} aria-hidden="true">
                <span
                  key={`${current.id}-${shot}`}
                  className={styles.reelBarFill}
                  style={{ animationDuration: `${SHOT_MS}ms` }}
                />
              </div>
            </div>
          ) : null}
          <div className={styles.sideFoot}>
            <PenParticles className={styles.pen} />
            <ToolDock tools={settings.tools ?? []} />
          </div>
        </motion.aside>
      </div>

      <div className={styles.ribbonWrap}>
        <div className={`${ink.container} ${styles.ribbonHead}`}>
          <p className={styles.hint}>Drag the reel</p>
          <p className={styles.hint}>Tap a frame</p>
        </div>
        <div className={styles.ribbonGlow} aria-hidden="true" />
        <div className={styles.ribbonStage}>
          <Ribbon items={stripItems} paused={paused} reduce={reduce} variant="back" activeRef={heroActive} />
          <Ribbon
            items={stripItems}
            onOpen={onOpen}
            paused={paused}
            reduce={reduce}
            variant="main"
            activeRef={heroActive}
          />
        </div>
      </div>
    </section>
  );
}
