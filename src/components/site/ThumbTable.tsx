"use client";

import { useEffect, useMemo, useRef } from "react";
import type { CSSProperties, PointerEvent } from "react";
import { useReducedMotion } from "framer-motion";
import type { WorkItem } from "@/lib/types";
import { cx } from "@/lib/utils";
import ov from "./table.module.css";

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
  far: boolean;
};

const PLANE_W = 1440;
const PLANE_H = 860;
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

// A full floor of prints: 10 x 10 cards laid edge to edge with jitter and overlap,
// seen straight from above. Bleeds past the edges so no bare floor shows.
function buildFloor(items: WorkItem[]): FloorCard[] {
  if (items.length === 0) return [];
  const rnd = makeRng(20261219);
  const out: FloorCard[] = [];
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const order = row * COLS + col;
      const source = items[(order * 37 + 5) % items.length];
      const cx = -46 + (col * (PLANE_W + 92)) / (COLS - 1);
      const cy = -36 + (row * (PLANE_H + 72)) / (ROWS - 1);
      const x = cx + (rnd() - 0.5) * 44;
      const y = cy + (rnd() - 0.5) * 34;
      const w = 166 + rnd() * 44;
      const z = Math.round(rnd() * 14);
      out.push({
        key: `${source.id}-${order}`,
        src: source.image,
        title: source.title,
        x,
        y,
        w,
        r: (rnd() - 0.5) * 26,
        z,
        order: row * COLS + (row % 2 === 0 ? col : COLS - 1 - col),
        far: col < 1 || col > COLS - 2,
      });
    }
  }
  return out;
}

export default function ThumbTable({ items }: { items: WorkItem[] }) {
  const reduce = useReducedMotion();
  const sceneRef = useRef<HTMLDivElement>(null);
  const planeRef = useRef<HTMLDivElement>(null);
  const popTimer = useRef<number | null>(null);
  const drag = useRef<{
    pointerId: number;
    kind: "card" | "orbit";
    startX: number;
    startY: number;
    card: HTMLElement | null;
    scale: number;
    lookX: number;
    lookY: number;
  } | null>(null);
  const cards = useMemo(() => buildFloor(items), [items]);

  useEffect(() => {
    return () => {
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
        active.card.style.setProperty("--dx", `${Math.max(-380, Math.min(380, dx / s))}px`);
        active.card.style.setProperty("--dy", `${Math.max(-260, Math.min(260, dy / s))}px`);
        active.card.style.setProperty("--spin", `${Math.max(-16, Math.min(16, dx * 0.05))}deg`);
      } else {
        setLook(
          Math.max(-1, Math.min(1, active.lookX + dx / 360)),
          Math.max(-1, Math.min(1, active.lookY + dy / 360)),
        );
      }
      return;
    }
    if (reduce || !scene) return;
    const rect = scene.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    setLook(nx * 2, ny * 2);
  };

  const onDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const target = event.target as HTMLElement | null;
    const card = target?.closest<HTMLElement>("[data-card]") ?? null;
    if (event.pointerType === "touch") {
      if (card) {
        if (popTimer.current) window.clearTimeout(popTimer.current);
        card.classList.remove(ov.pilePopped);
        void card.offsetWidth;
        card.classList.add(ov.pilePopped);
        popTimer.current = window.setTimeout(() => card.classList.remove(ov.pilePopped), 1400);
      }
      return;
    }
    const plane = planeRef.current;
    const scale = plane && plane.offsetWidth > 0 ? plane.offsetWidth / PLANE_W : 1;
    const scene = sceneRef.current;
    drag.current = {
      pointerId: event.pointerId,
      kind: card ? "card" : "orbit",
      startX: event.clientX,
      startY: event.clientY,
      card,
      scale,
      lookX: Number(scene?.style.getPropertyValue("--look-x")) || 0,
      lookY: Number(scene?.style.getPropertyValue("--look-y")) || 0,
    };
    if (card) card.classList.add(ov.pileDragging);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* ignore */
    }
  };

  const release = (event: PointerEvent<HTMLDivElement>) => {
    const active = drag.current;
    if (!active || active.pointerId !== event.pointerId) return;
    if (active.card) {
      active.card.classList.remove(ov.pileDragging);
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
      className={cx(ov.pileScene, reduce ? ov.pileStatic : null)}
      aria-hidden="true"
      onPointerMove={onMove}
      onPointerDown={onDown}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={onLeave}
    >
      <div className={ov.pileStage}>
        <div ref={planeRef} className={ov.pilePlane}>
          {cards.map((card) => (
            <div
              key={card.key}
              data-card={card.key}
              className={cx(ov.pileCard, card.far ? ov.pileFar : null)}
              style={
                {
                  "--x": `${card.x.toFixed(1)}px`,
                  "--y": `${card.y.toFixed(1)}px`,
                  "--w": `${card.w.toFixed(1)}px`,
                  "--r": `${card.r.toFixed(2)}deg`,
                  "--z": card.z,
                  "--order": card.order,
                  zIndex: card.order + 1,
                } as CSSProperties
              }
            >
              <div className={ov.pileBody}>
                <span className={ov.pileEdge} />
                <div className={ov.pilePrint}>
                  <img
                    src={card.src}
                    alt=""
                    draggable={false}
                    loading={card.order > 18 ? "lazy" : "eager"}
                    decoding="async"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                  <span className={ov.pileSheen} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <span className={ov.pileLight} />
    </div>
  );
}
