"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { WorkItem } from "@/lib/types";
import styles from "./risoCarousel.module.css";

const useIsoLayout = typeof window !== "undefined" ? useLayoutEffect : useEffect;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const mod = (v: number, n: number) => ((v % n) + n) % n;

type Dims = { cw: number; gap: number; depth: number; visible: number; compact: boolean };

const STIFF = 108;
const DAMP = 17.5;
const DRIFT = 0.045;
const MAX_VEL = 9.5;

export default function RisoCarousel({
  items,
  onOpen,
  label = "Featured thumbnails",
}: {
  items: WorkItem[];
  onOpen?: (item: WorkItem) => void;
  label?: string;
}) {
  const list = useMemo(() => items.slice(0, 14), [items]);
  const n = list.length;

  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const deckRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const dimsRef = useRef<Dims>({ cw: 420, gap: 260, depth: 190, visible: 2.35, compact: false });

  const posRef = useRef(0);
  const targetRef = useRef(0);
  const velRef = useRef(0);
  const tiltRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const dragRef = useRef<{
    id: number;
    startX: number;
    startPos: number;
    lastPos: number;
    lastT: number;
    moved: boolean;
    card: number | null;
    moving: boolean;
  } | null>(null);
  const suppressRef = useRef(false);
  const hoverRef = useRef(false);
  const focusRef = useRef(false);
  const visibleRef = useRef(true);
  const hiddenRef = useRef(false);
  const playingRef = useRef(true);
  const reduceRef = useRef(false);
  const idleUntilRef = useRef(0);
  const activeRef = useRef(0);

  const [active, setActive] = useState(0);
  const [loaded, setLoaded] = useState<Record<string, boolean>>({});
  const [playing, setPlaying] = useState(true);

  const measure = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    const width = el.clientWidth;
    const compact = width < 680;
    const cw = clamp(compact ? width * 0.78 : width * 0.6, 220, 560);
    const gap = cw * (compact ? 0.7 : 0.6);
    const depth = cw * (compact ? 0.32 : 0.46);
    dimsRef.current = { cw, gap, depth, visible: compact ? 1.35 : 2.35, compact };
    el.style.setProperty("--cw", `${cw.toFixed(1)}px`);
    if (deckRef.current) deckRef.current.style.setProperty("--cw", `${cw.toFixed(1)}px`);
  }, []);

  const apply = useCallback(() => {
    const { gap, depth, visible } = dimsRef.current;
    const pos = posRef.current;
    const deck = deckRef.current;
    if (deck) {
      const t = tiltRef.current;
      const rx = (t.x * 6).toFixed(3);
      const ry = (t.y * 9).toFixed(3);
      deck.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
    }
    for (let i = 0; i < n; i += 1) {
      const el = cardRefs.current[i];
      if (!el) continue;
      let d = mod(i - pos, n);
      if (d > n / 2) d -= n;
      const ad = Math.abs(d);
      if (ad > visible + 0.4) {
        el.style.visibility = "hidden";
        el.style.opacity = "0";
        continue;
      }
      const edge = clamp((visible + 0.4 - ad) / 0.4, 0, 1);
      const x = d * gap;
      const y = ad * 10;
      const z = -Math.pow(ad, 1.15) * depth;
      const ry = clamp(d * 30, -52, 52);
      const s = 1 - Math.min(ad, 2.6) * 0.055;
      const op = clamp(1.08 - ad * 0.26, 0, 1) * edge;
      el.style.visibility = "visible";
      el.style.opacity = op.toFixed(3);
      el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, ${z.toFixed(2)}px) rotateY(${ry.toFixed(2)}deg) scale(${s.toFixed(4)})`;
      el.style.zIndex = String(1000 - Math.round(ad * 100));
      const focusable = Math.round(ad) === 0;
      el.tabIndex = focusable ? 0 : -1;
      if (focusable) el.removeAttribute("aria-hidden");
      else el.setAttribute("aria-hidden", "true");
    }
  }, [n]);

  const syncActive = useCallback(() => {
    if (!n) return;
    const idx = mod(Math.round(posRef.current), n);
    if (idx !== activeRef.current) {
      activeRef.current = idx;
      setActive(idx);
    }
  }, [n]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      reduceRef.current = mq.matches;
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !n) return;
    measure();
    const ro = new ResizeObserver(() => {
      measure();
      apply();
    });
    if (viewportRef.current) ro.observe(viewportRef.current);

    const io = new IntersectionObserver(
      (entries) => {
        visibleRef.current = entries.some((entry) => entry.isIntersecting);
      },
      { threshold: 0.05 },
    );
    io.observe(root);

    const onVis = () => {
      hiddenRef.current = document.hidden;
    };
    document.addEventListener("visibilitychange", onVis);

    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const t = tiltRef.current;
      const tx = dragRef.current ? t.x : t.tx;
      const ty = dragRef.current ? t.y : t.ty;
      t.x += (tx - t.x) * (1 - Math.exp(-dt * 9));
      t.y += (ty - t.y) * (1 - Math.exp(-dt * 9));

      if (!dragRef.current) {
        const target = targetRef.current;
        const reduce = reduceRef.current;
        const sub = 2;
        const h = dt / sub;
        for (let s = 0; s < sub; s += 1) {
          const force = (target - posRef.current) * STIFF - velRef.current * DAMP;
          velRef.current += force * h;
          posRef.current += velRef.current * h;
        }
        if (Math.abs(target - posRef.current) < 0.0006 && Math.abs(velRef.current) < 0.01) {
          posRef.current = target;
          velRef.current = 0;
          const idle =
            playingRef.current &&
            !reduce &&
            !hoverRef.current &&
            !focusRef.current &&
            visibleRef.current &&
            !hiddenRef.current &&
            now > idleUntilRef.current;
          if (idle) {
            posRef.current += DRIFT * dt;
            targetRef.current = posRef.current;
          }
        }
      }
      apply();
      syncActive();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [apply, measure, n, syncActive]);

  useIsoLayout(() => {
    measure();
    apply();
  }, [apply, measure, list]);

  const goTo = useCallback(
    (index: number, immediate = false) => {
      if (!n) return;
      const cur = Math.round(posRef.current);
      let delta = mod(index - cur, n);
      if (delta > n / 2) delta -= n;
      targetRef.current = cur + delta;
      if (reduceRef.current || immediate) {
        posRef.current = targetRef.current;
        velRef.current = 0;
      }
      idleUntilRef.current = performance.now() + 3600;
    },
    [n],
  );

  const step = useCallback(
    (dir: number) => {
      if (!n) return;
      if (reduceRef.current) {
        posRef.current = Math.round(posRef.current) + dir;
        targetRef.current = posRef.current;
        velRef.current = 0;
        apply();
        syncActive();
      } else {
        const cur = Math.round(targetRef.current);
        targetRef.current = cur + dir;
        idleUntilRef.current = performance.now() + 3600;
      }
    },
    [apply, n, syncActive],
  );

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const cardEl = (event.target as HTMLElement).closest<HTMLElement>("[data-card-index]");
    const card = cardEl ? Number(cardEl.dataset.cardIndex) : null;
    const moving =
      Math.abs(targetRef.current - posRef.current) > 0.02 || Math.abs(velRef.current) > 0.05;
    const drag = {
      id: event.pointerId,
      startX: event.clientX,
      startPos: posRef.current,
      lastPos: posRef.current,
      lastT: performance.now(),
      moved: false,
      card: Number.isFinite(card) ? card : null,
      moving,
    };
    dragRef.current = drag;
    suppressRef.current = false;
    velRef.current = 0;
    targetRef.current = Math.round(posRef.current);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (event.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    tiltRef.current.tx = clamp(nx * 2, -1, 1);
    tiltRef.current.ty = clamp(ny * 2, -1, 1);
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) > 5) {
      drag.moved = true;
      try {
        event.currentTarget.setPointerCapture?.(event.pointerId);
      } catch {
        /* capture unavailable */
      }
    }
    if (!drag.moved) return;
    if (reduceRef.current) return;
    const { gap } = dimsRef.current;
    const next = drag.startPos - dx / gap;
    const now = performance.now();
    const dt = Math.max(4, now - drag.lastT) / 1000;
    const inst = (next - drag.lastPos) / dt;
    velRef.current = clamp(velRef.current * 0.55 + inst * 0.45, -MAX_VEL, MAX_VEL);
    posRef.current = next;
    drag.lastPos = next;
    drag.lastT = now;
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    dragRef.current = null;
    try {
      if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      /* already released */
    }
    /* placeholder: keeps state in sync below */
    const cancelled = event.type === "pointercancel";
    if (drag.moved) {
      if (reduceRef.current) {
        posRef.current = Math.round(posRef.current);
        targetRef.current = posRef.current;
        velRef.current = 0;
      } else {
        const projected = posRef.current + velRef.current * 0.32;
        targetRef.current = Math.round(projected);
        velRef.current = clamp(velRef.current, -MAX_VEL, MAX_VEL);
      }
      suppressRef.current = true;
      window.setTimeout(() => {
        suppressRef.current = false;
      }, 0);
    } else if (!cancelled && !drag.moving && drag.card !== null && list[drag.card]) {
      if (activeRef.current === drag.card) {
        onOpen?.(list[drag.card]);
      } else {
        goTo(drag.card);
      }
      suppressRef.current = true;
      window.setTimeout(() => {
        suppressRef.current = false;
      }, 0);
    }
    idleUntilRef.current = performance.now() + 2400;
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    }
  };

  const togglePlaying = () => {
    setPlaying((prev) => {
      const next = !prev;
      playingRef.current = next;
      idleUntilRef.current = performance.now() + 600;
      return next;
    });
  };

  if (!n) {
    return (
      <div className={styles.empty} role="region" aria-label={label}>
        <p>No thumbnails to show yet.</p>
        <a href="#work" className={styles.emptyLink}>
          Open the portfolio
        </a>
      </div>
    );
  }

  const current = list[active] ?? list[0];

  return (
    <div
      ref={rootRef}
      className={styles.root}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      onKeyDown={onKeyDown}
    >
      <div
        ref={viewportRef}
        className={styles.viewport}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerEnter={() => {
          hoverRef.current = true;
          targetRef.current = Math.round(posRef.current);
        }}
        onPointerLeave={() => {
          hoverRef.current = false;
          tiltRef.current.tx = 0;
          tiltRef.current.ty = 0;
          idleUntilRef.current = performance.now() + 1500;
        }}
        onFocus={() => {
          focusRef.current = true;
          targetRef.current = Math.round(posRef.current);
        }}
        onBlur={() => {
          focusRef.current = false;
          idleUntilRef.current = performance.now() + 1500;
        }}
      >
        <span className={styles.floorGlow} aria-hidden="true" />
        <div ref={deckRef} className={styles.deck}>
          {list.map((item, i) => {
            const dist = Math.min(mod(i - active, n), n - mod(i - active, n));
            const isActive = dist === 0;
            return (
              <button
                key={item.id}
                type="button"
                data-card-index={i}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                className={`${styles.card} ${isActive ? styles.cardActive : ""}`}
                onClick={() => {
                  if (suppressRef.current) {
                    suppressRef.current = false;
                    return;
                  }
                  if (isActive) {
                    onOpen?.(item);
                  } else {
                    goTo(i);
                  }
                }}
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${n}: ${isActive ? `Open ${item.title}` : `Show ${item.title}`}`}
                draggable={false}
              >
                <span className={styles.frame}>
                  <span className={styles.shimmer} aria-hidden="true" data-ready={loaded[item.id] ? "true" : "false"} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image}
                    alt={item.alt || item.title}
                    loading={i < 5 ? "eager" : "lazy"}
                    decoding="async"
                    draggable={false}
                    className={styles.img}
                    data-loaded={loaded[item.id] ? "true" : "false"}
                    onLoad={() => setLoaded((prev) => (prev[item.id] ? prev : { ...prev, [item.id]: true }))}
                  />
                  <span className={styles.sheen} aria-hidden="true" />
                </span>
                {isActive ? (
                  <span className={styles.badge} aria-hidden="true">
                    {item.category}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className={styles.caption}>
        <div className={styles.captionText} key={current.id}>
          <span className={styles.captionTitle}>{current.title}</span>
          <span className={styles.captionMeta}>{current.category}</span>
        </div>
        <div className={styles.controls}>
          <button type="button" className={styles.ctrl} onClick={() => step(-1)} aria-label="Previous thumbnail">
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <span className={styles.counter} aria-live="off">
            <b>{String(active + 1).padStart(2, "0")}</b> / {String(n).padStart(2, "0")}
          </span>
          <button type="button" className={styles.ctrl} onClick={() => step(1)} aria-label="Next thumbnail">
            <ChevronRight size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`${styles.ctrl} ${styles.playBtn}`}
            onClick={togglePlaying}
            aria-label={playing ? "Pause auto-rotation" : "Play auto-rotation"}
            aria-pressed={!playing}
          >
            {playing ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
          </button>
        </div>
      </div>
      <p className={styles.srOnly} aria-live="polite">
        {playing ? "" : "Auto-rotation paused."}
      </p>
    </div>
  );
}
