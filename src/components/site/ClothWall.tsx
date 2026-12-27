"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { Hand, Wind } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import type { ClientReview, WorkItem } from "@/lib/types";
import { cx } from "@/lib/utils";
import { SectionHead } from "./ui";
import shared from "./shared.module.css";
import styles from "./wall.module.css";

type Body = {
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  a: number;
  va: number;
  dragging: boolean;
  pointerId: number | null;
  grabX: number;
  grabY: number;
  tx: number;
  ty: number;
};

type Home = { x: number; y: number; w: number; h: number };

type Layout = { width: number; cols: number; pad: number; gap: number; cardW: number };

function freshBody(): Body {
  return { ox: 0, oy: 0, vx: 0, vy: 0, a: 0, va: 0, dragging: false, pointerId: null, grabX: 0, grabY: 0, tx: 0, ty: 0 };
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export default function ClothWall({ cards, reviews }: { cards: WorkItem[]; reviews: ClientReview[] }) {
  const reduce = useReducedMotion();
  const entries = useMemo(() => {
    const count = Math.min(8, cards.length, reviews.length);
    return Array.from({ length: count }, (_, i) => ({
      id: `${cards[i].id}-${i}`,
      card: cards[(i * 3) % cards.length],
      review: reviews[i % reviews.length],
    }));
  }, [cards, reviews]);

  const [layout, setLayout] = useState<Layout | null>(null);
  const layoutRef = useRef<Layout | null>(null);
  const wallHRef = useRef(640);

  const wallRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const homesRef = useRef<Home[]>([]);
  const bodiesRef = useRef<Body[]>([]);
  const rafRef = useRef(0);
  const lastRef = useRef(0);
  const inViewRef = useRef(true);
  const reduceRef = useRef(Boolean(reduce));
  reduceRef.current = Boolean(reduce);

  const writeBody = useCallback((index: number) => {
    const el = cardRefs.current[index];
    const home = homesRef.current[index];
    const body = bodiesRef.current[index];
    if (!el || !home || !body) return;
    el.style.transform = `translate3d(${(home.x + body.ox).toFixed(2)}px, ${(home.y + body.oy).toFixed(2)}px, 0) rotate(${body.a.toFixed(2)}deg)`;
  }, []);

  const wake = useCallback(() => {
    if (reduceRef.current || rafRef.current || !inViewRef.current) return;
    lastRef.current = 0;
    rafRef.current = requestAnimationFrame(function tick(now: number) {
      rafRef.current = 0;
      const homes = homesRef.current;
      const bodies = bodiesRef.current;
      if (!homes.length || !bodies.length) return;
      const dt = lastRef.current ? Math.min(0.032, (now - lastRef.current) / 1000) : 0.016;
      lastRef.current = now;
      let energy = 0;

      for (let i = 0; i < bodies.length; i += 1) {
        const b = bodies[i];
        if (b.dragging) {
          b.vx += ((b.tx - b.ox) * 250 - b.vx * 28) * dt;
          b.ox += b.vx * dt;
          b.vy += ((b.ty - b.oy) * 250 - b.vy * 28) * dt;
          b.oy += b.vy * dt;
          const targetA = clamp(b.vx * 0.028, -16, 16);
          b.va += ((targetA - b.a) * 150 - b.va * 17) * dt;
          b.a += b.va * dt;
        } else {
          b.vx += (-b.ox * 54 - b.vx * 5.4) * dt;
          b.ox += b.vx * dt;
          b.vy += (-b.oy * 46 - b.vy * 6.2) * dt;
          b.oy += b.vy * dt;
          b.va += (-b.a * 44 - b.va * 3.3) * dt;
          b.a += b.va * dt;
        }
      }

      for (let i = 0; i < bodies.length; i += 1) {
        for (let j = i + 1; j < bodies.length; j += 1) {
          const bi = bodies[i];
          const bj = bodies[j];
          const dx = homes[i].x + bi.ox - (homes[j].x + bj.ox);
          const dy = homes[i].y + bi.oy - (homes[j].y + bj.oy);
          const minX = homes[i].w * 0.86;
          const minY = homes[i].h * 0.78;
          const adx = Math.abs(dx);
          const ady = Math.abs(dy);
          if (adx < minX && ady < minY) {
            const px = minX - adx;
            const py = minY - ady;
            if (px < py) {
              const dir = dx >= 0 ? 1 : -1;
              const push = Math.min(px, 46) * 0.5;
              if (!bi.dragging) {
                bi.ox += dir * push;
                bi.vx += dir * px * 5;
              }
              if (!bj.dragging) {
                bj.ox -= dir * push;
                bj.vx -= dir * px * 5;
              }
            } else {
              const dir = dy >= 0 ? 1 : -1;
              const push = Math.min(py, 46) * 0.5;
              if (!bi.dragging) {
                bi.oy += dir * push;
                bi.vy += dir * py * 5;
              }
              if (!bj.dragging) {
                bj.oy -= dir * push;
                bj.vy -= dir * py * 5;
              }
            }
          }
        }
      }

      for (let i = 0; i < bodies.length; i += 1) {
        const b = bodies[i];
        writeBody(i);
        energy = Math.max(
          energy,
          b.dragging ? 1 : 0,
          Math.abs(b.ox),
          Math.abs(b.oy),
          Math.abs(b.vx) * 0.04,
          Math.abs(b.vy) * 0.04,
          Math.abs(b.a) * 1.5,
          Math.abs(b.va) * 0.12,
        );
      }

      if (energy < 0.06) {
        for (let i = 0; i < bodies.length; i += 1) {
          const b = bodies[i];
          b.ox = 0.0001;
          b.oy = 0.0001;
          b.vx = 0;
          b.vy = 0;
          b.a = 0;
          b.va = 0;
          writeBody(i);
        }
        lastRef.current = 0;
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    });
  }, [writeBody]);

  useEffect(() => {
    const wall = wallRef.current;
    if (!wall) return;
    const measure = () => {
      const width = wall.clientWidth;
      if (!width) return;
      const cols = width >= 980 ? 4 : width >= 600 ? 3 : 2;
      const pad = width < 600 ? 8 : 22;
      const gap = width < 600 ? 12 : 22;
      const cardW = Math.floor((width - pad * 2 - gap * (cols - 1)) / cols);
      const prev = layoutRef.current;
      if (prev && prev.width === width && prev.cols === cols && prev.cardW === cardW) return;
      const next = { width, cols, pad, gap, cardW };
      layoutRef.current = next;
      setLayout(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(wall);
    return () => ro.disconnect();
  }, [entries.length]);

  useLayoutEffect(() => {
    const wall = wallRef.current;
    if (!layout || !wall || !entries.length) return;
    const els = cardRefs.current;
    const heights = entries.map((_, i) => els[i]?.offsetHeight ?? 0);
    const cardH = Math.max(150, ...heights);
    const topRoom = 26;
    homesRef.current = entries.map((_, i) => {
      const col = i % layout.cols;
      const row = Math.floor(i / layout.cols);
      return {
        x: layout.pad + col * (layout.cardW + layout.gap),
        y: layout.pad + topRoom + row * (cardH + layout.gap),
        w: layout.cardW,
        h: cardH,
      };
    });
    const rows = Math.ceil(entries.length / layout.cols);
    const nextH = Math.round(layout.pad * 2 + topRoom + rows * cardH + (rows - 1) * layout.gap + 44);
    wallHRef.current = nextH;
    wall.style.height = `${nextH}px`;
    bodiesRef.current = entries.map(() => freshBody());
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    homesRef.current.forEach((_, i) => {
      const el = els[i];
      if (el) {
        el.classList.remove(styles.lifted);
        el.style.zIndex = "";
      }
      writeBody(i);
    });
    wall.classList.add(styles.ready);
  }, [layout, entries, writeBody]);

  useEffect(() => {
    const wall = wallRef.current;
    if (!wall) return;
    const observer = new IntersectionObserver((items) => {
      inViewRef.current = items.some((entry) => entry.isIntersecting);
      if (inViewRef.current) wake();
    });
    observer.observe(wall);
    return () => {
      observer.disconnect();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    };
  }, [wake]);

  const pointerPos = (event: PointerEvent<HTMLDivElement>) => {
    const wall = wallRef.current;
    const rect = wall?.getBoundingClientRect();
    return { x: event.clientX - (rect?.left ?? 0), y: event.clientY - (rect?.top ?? 0) };
  };

  const onDown = (index: number, event: PointerEvent<HTMLDivElement>) => {
    if (reduceRef.current) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const body = bodiesRef.current[index];
    const home = homesRef.current[index];
    const el = cardRefs.current[index];
    if (!body || !home || !el) return;
    const pos = pointerPos(event);
    body.dragging = true;
    body.pointerId = event.pointerId;
    body.grabX = pos.x - (home.x + body.ox);
    body.grabY = pos.y - (home.y + body.oy);
    body.tx = body.ox;
    body.ty = body.oy;
    el.classList.add(styles.lifted);
    el.style.zIndex = "40";
    try {
      el.setPointerCapture(event.pointerId);
    } catch {
      /* ignore */
    }
    wake();
  };

  const onMove = (index: number, event: PointerEvent<HTMLDivElement>) => {
    const body = bodiesRef.current[index];
    const home = homesRef.current[index];
    if (!body || !home || !body.dragging || body.pointerId !== event.pointerId) return;
    const pos = pointerPos(event);
    body.tx = clamp(pos.x - body.grabX - home.x, -home.x, (layout?.width ?? 1000) - home.x - home.w);
    body.ty = clamp(pos.y - body.grabY - home.y, -home.y, wallHRef.current - home.y - home.h);
    wake();
  };

  const release = (index: number, event: PointerEvent<HTMLDivElement>) => {
    const body = bodiesRef.current[index];
    const el = cardRefs.current[index];
    if (!body || !el || body.pointerId !== event.pointerId) return;
    body.dragging = false;
    body.pointerId = null;
    el.classList.remove(styles.lifted);
    el.style.zIndex = "";
    try {
      el.releasePointerCapture(event.pointerId);
    } catch {
      /* ignore */
    }
    wake();
  };

  const toss = () => {
    if (reduceRef.current) return;
    const bodies = bodiesRef.current;
    bodies.forEach((b, i) => {
      const dir = i % 2 === 0 ? 1 : -1;
      b.vx += dir * (260 + Math.random() * 520);
      b.vy += -220 - Math.random() * 320;
      b.va += dir * (40 + Math.random() * 90);
      b.ox += dir * 4;
      b.oy -= 2;
    });
    wake();
  };

  const onKey = (index: number, event: KeyboardEvent<HTMLDivElement>) => {
    if (reduceRef.current) return;
    const body = bodiesRef.current[index];
    if (!body) return;
    const nudge: Record<string, [number, number]> = {
      ArrowLeft: [-340, 0],
      ArrowRight: [340, 0],
      ArrowUp: [0, -300],
      ArrowDown: [0, 260],
    };
    const hit = nudge[event.key];
    if (hit) {
      event.preventDefault();
      body.vx += hit[0];
      body.vy += hit[1];
      body.va += hit[0] * 0.08;
      wake();
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      body.vx += (Math.random() - 0.5) * 900;
      body.vy -= 320;
      body.va += (Math.random() - 0.5) * 140;
      wake();
    }
  };

  return (
    <section id="wall" className={shared.section} aria-labelledby="wall-title">
      <div className={shared.container}>
        <SectionHead
          no="05"
          id="wall-title"
          eyebrow="Clients"
          parts={["Pick one.", { text: "Toss it.", accent: true }]}
          lead="Every thumbnail carries a note from the creator behind it. Drag them, throw them, watch them swing back."
          aside={
            <>
              <span className={styles.hintPill}>
                <Hand size={15} aria-hidden="true" />
                Drag any card
              </span>
              <button
                type="button"
                className={cx(shared.btn, shared.btnGhost)}
                onClick={toss}
                disabled={Boolean(reduce)}
                title={reduce ? "Turned off for reduced motion" : undefined}
              >
                <Wind size={16} strokeWidth={2.2} aria-hidden="true" />
                Toss them
              </button>
            </>
          }
        />

        {entries.length === 0 ? (
          <div className={shared.empty}>
            <h3>No client notes yet</h3>
            <p>Add thumbnails in the studio and the wall fills up with client notes.</p>
          </div>
        ) : (
          <div
            ref={wallRef}
            className={styles.wall}
            aria-label="Client wall. Drag cards or use arrow keys to nudge them."
          >
            <span className={styles.rail} aria-hidden="true" />
            <span className={styles.spot} aria-hidden="true" />
            {entries.map((entry, index) => {
              const sized = layout ? { width: layout.cardW } : undefined;
              const card = entry.card;
              const review = entry.review;
              return (
                <div
                  key={entry.id}
                  ref={(node) => {
                    cardRefs.current[index] = node;
                  }}
                  className={styles.card}
                  style={{ ...sized, transitionDelay: `${Math.min(index, 7) * 60}ms` }}
                  tabIndex={0}
                  role="group"
                  aria-label={`Note from ${review.name}, ${review.role}: ${review.quote}`}
                  onPointerDown={(event) => onDown(index, event)}
                  onPointerMove={(event) => onMove(index, event)}
                  onPointerUp={(event) => release(index, event)}
                  onPointerCancel={(event) => release(index, event)}
                  onKeyDown={(event) => onKey(index, event)}
                >
                  <span className={styles.clip} aria-hidden="true">
                    <i />
                  </span>
                  <div className={styles.photo}>
                    <img src={card.image} alt="" loading="lazy" decoding="async" draggable={false} />
                    <span className={styles.gloss} aria-hidden="true" />
                    <span className={styles.cat}>{card.category}</span>
                  </div>
                  <div className={styles.note}>
                    <p className={styles.quote}>“{review.quote}”</p>
                    <p className={styles.who}>
                      <strong>{review.name}</strong>
                      <span>{review.role}</span>
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
