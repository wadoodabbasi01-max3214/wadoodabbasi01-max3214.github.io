"use client";

import { useEffect, useMemo, useRef } from "react";
import type { CSSProperties, PointerEvent } from "react";
import { useReducedMotion } from "framer-motion";
import type { WorkItem } from "@/lib/types";
import { cx } from "@/lib/utils";
import styles from "./hero.module.css";

type FloorCard = {
  key: string;
  src: string;
  title: string;
  x: number;
  y: number;
  w: number;
  r: number;
  z: number;
  order: number;
};

const PLANE_W = 1440;
const PLANE_H = 880;
const COLS = 10;
const ROWS = 10;

function makeRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildFloor(items: WorkItem[]): FloorCard[] {
  if (items.length === 0) return [];
  const rnd = makeRng(20261219);
  const out: FloorCard[] = [];
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const index = row * COLS + col;
      const source = items[(index * 37 + 5) % items.length];
      const cx = -42 + (col * (PLANE_W + 84)) / (COLS - 1);
      const cy = -34 + (row * (PLANE_H + 68)) / (ROWS - 1);
      out.push({
        key: `${source.id}-${index}`,
        src: source.image,
        title: source.title,
        x: cx + (rnd() - 0.5) * 42,
        y: cy + (rnd() - 0.5) * 32,
        w: 170 + rnd() * 44,
        r: (rnd() - 0.5) * 22,
        z: Math.round(rnd() * 10),
        order: row * COLS + (row % 2 === 0 ? col : COLS - 1 - col),
      });
    }
  }
  return out;
}

/**
 * Top-down 3D floor: 100 prints covering the whole hero floor edge to edge.
 * Cards sit on a tilted perspective plane with real Z depth and layered shadows.
 * Hover lifts a print, drag pulls it out (it springs back), drag empty space pans the view.
 */
export default function ThumbFloor({ items }: { items: WorkItem[] }) {
  const reduce = useReducedMotion();
  const sceneRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const popTimer = useRef<number | null>(null);
  const drag = useRef<{
    pointerId: number;
    kind: "card" | "pan";
    startX: number;
    startY: number;
    card: HTMLElement | null;
    scale: number;
    lookX: number;
    lookY: number;
  } | null>(null);
  const cards = useMemo(() => buildFloor(items), [items]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const fit = () => {
      const width = stage.clientWidth;
      if (!width) return;
      const scale = width < 640 ? Math.max(width / PLANE_W, 0.54) : Math.max(width / PLANE_W, 0.82) * 1.06;
      stage.style.setProperty("--s", scale.toFixed(4));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(stage);
    return () => {
      observer.disconnect();
      drag.current = null;
      if (popTimer.current) window.clearTimeout(popTimer.current);
    };
  }, []);

  const setLook = (x: number, y: number) => {
    const scene = sceneRef.current;
    if (!scene) return;
    scene.style.setProperty("--look-x", x.toFixed(3));
    scene.style.setProperty("--look-y", y.toFixed(3));
  };

  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const scene = sceneRef.current;
    const active = drag.current;
    if (active && active.pointerId === event.pointerId) {
      const dx = event.clientX - active.startX;
      const dy = event.clientY - active.startY;
      if (active.kind === "card" && active.card) {
        const s = active.scale || 1;
        active.card.style.setProperty("--dx", `${Math.max(-360, Math.min(360, dx / s))}px`);
        active.card.style.setProperty("--dy", `${Math.max(-250, Math.min(250, dy / s))}px`);
        active.card.style.setProperty("--spin", `${Math.max(-15, Math.min(15, dx * 0.045))}deg`);
      } else {
        setLook(
          Math.max(-1, Math.min(1, active.lookX + dx / 380)),
          Math.max(-1, Math.min(1, active.lookY + dy / 380)),
        );
      }
      return;
    }
    if (reduce || !scene) return;
    const rect = scene.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    setLook(((event.clientX - rect.left) / rect.width - 0.5) * 2, ((event.clientY - rect.top) / rect.height - 0.5) * 2);
  };

  const onDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const target = event.target as HTMLElement | null;
    const card = target?.closest<HTMLElement>("[data-card]") ?? null;
    if (event.pointerType === "touch") {
      if (card) {
        if (popTimer.current) window.clearTimeout(popTimer.current);
        card.classList.remove(styles.popped);
        void card.offsetWidth;
        card.classList.add(styles.popped);
        popTimer.current = window.setTimeout(() => card.classList.remove(styles.popped), 1400);
      }
      return;
    }
    const stage = stageRef.current;
    const scale = Number(stage?.style.getPropertyValue("--s")) || 1;
    const scene = sceneRef.current;
    drag.current = {
      pointerId: event.pointerId,
      kind: card ? "card" : "pan",
      startX: event.clientX,
      startY: event.clientY,
      card,
      scale,
      lookX: Number(scene?.style.getPropertyValue("--look-x")) || 0,
      lookY: Number(scene?.style.getPropertyValue("--look-y")) || 0,
    };
    if (card) card.classList.add(styles.dragging);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* capture unavailable */
    }
  };

  const release = (event: PointerEvent<HTMLDivElement>) => {
    const active = drag.current;
    if (!active || active.pointerId !== event.pointerId) return;
    if (active.card) {
      active.card.classList.remove(styles.dragging);
      active.card.style.removeProperty("--dx");
      active.card.style.removeProperty("--dy");
      active.card.style.removeProperty("--spin");
    }
    drag.current = null;
  };

  const onLeave = () => {
    if (drag.current) return;
    setLook(0, 0);
  };

  if (cards.length === 0) return null;

  return (
    <div
      ref={sceneRef}
      className={cx(styles.floorScene, reduce ? styles.floorStatic : null)}
      aria-hidden="true"
      onPointerMove={onMove}
      onPointerDown={onDown}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={onLeave}
    >
      <div ref={stageRef} className={styles.floorStage}>
        <div className={styles.floorPlane}>
          <span className={styles.floorShadow} />
          {cards.map((card) => (
            <div
              key={card.key}
              data-card={card.key}
              className={styles.pileCard}
              style={
                {
                  "--x": `${card.x.toFixed(1)}px`,
                  "--y": `${card.y.toFixed(1)}px`,
                  "--w": `${card.w.toFixed(1)}px`,
                  "--r": `${card.r.toFixed(2)}deg`,
                  "--z": `${card.z}px`,
                  "--order": card.order,
                  zIndex: card.order + 1,
                } as CSSProperties
              }
            >
              <div className={styles.pileBody}>
                <span className={styles.pileEdge} />
                <div className={styles.pilePrint}>
                  <img
                    src={card.src}
                    alt=""
                    draggable={false}
                    loading={card.order > 16 ? "lazy" : "eager"}
                    decoding="async"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                  <span className={styles.pileSheen} />
                </div>
              </div>
            </div>
          ))}
        </div>
        <span className={styles.floorSpot} />
      </div>
      <span className={styles.floorHint}>
        <span className={styles.hintDesktop}>Hover to lift · Drag a thumbnail · Drag the floor to pan</span>
        <span className={styles.hintTouch}>Tap a thumbnail to bring it forward</span>
      </span>
    </div>
  );
}
