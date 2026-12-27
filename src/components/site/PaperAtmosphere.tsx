"use client";

import { useEffect, useRef } from "react";
import styles from "./paperAtmosphere.module.css";

type Props = {
  paused?: boolean;
  frames?: string[];
};

type Blob = { x: number; y: number; rx: number; ry: number; color: string; sx: number; sy: number; phase: number };

/* Warm press-room washes: vermilion, press gold and warm umber on paper */
const BLOBS: Blob[] = [
  { x: 0.22, y: 0.14, rx: 0.46, ry: 0.36, color: "rgba(232,67,27,0.11)", sx: 0.1, sy: 0.07, phase: 0.2 },
  { x: 0.8, y: 0.2, rx: 0.4, ry: 0.34, color: "rgba(239,180,58,0.22)", sx: 0.08, sy: 0.09, phase: 1.7 },
  { x: 0.56, y: 0.84, rx: 0.48, ry: 0.32, color: "rgba(239,180,58,0.16)", sx: 0.06, sy: 0.06, phase: 3.1 },
  { x: 0.9, y: 0.74, rx: 0.34, ry: 0.3, color: "rgba(232,67,27,0.08)", sx: 0.05, sy: 0.08, phase: 4.4 },
];

const PAPER = "#F3EDE1";

export default function PaperAtmosphere({ paused = false }: Props) {
  const glowRef = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    const glow = glowRef.current;
    if (!glow) return;
    const gctx = glow.getContext("2d");
    if (!gctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const state = { tx: 0.5, ty: 0.5, mx: 0.5, my: 0.5 };

    const resize = () => {
      glow.width = 160;
      glow.height = Math.max(90, Math.round((160 * window.innerHeight) / Math.max(window.innerWidth, 1)));
    };

    const draw = (t: number) => {
      const gw = glow.width;
      const gh = glow.height;
      gctx.globalCompositeOperation = "source-over";
      gctx.fillStyle = PAPER;
      gctx.fillRect(0, 0, gw, gh);
      const px = (state.mx - 0.5) * 0.12;
      const py = (state.my - 0.5) * 0.12;
      for (const b of BLOBS) {
        const bx = (b.x + Math.sin(t * b.sx + b.phase) * 0.08 + px) * gw;
        const by = (b.y + Math.cos(t * b.sy + b.phase) * 0.07 + py) * gh;
        const r = Math.max(gw, gh) * Math.max(b.rx, b.ry) * 0.9;
        const grad = gctx.createRadialGradient(bx, by, 0, bx, by, r);
        grad.addColorStop(0, b.color);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        gctx.save();
        gctx.translate(bx, by);
        gctx.scale(1, b.ry / b.rx);
        gctx.translate(-bx, -by);
        gctx.fillStyle = grad;
        gctx.fillRect(0, 0, gw, gh);
        gctx.restore();
      }
    };

    const onPointer = (event: PointerEvent) => {
      state.tx = event.clientX / Math.max(window.innerWidth, 1);
      state.ty = event.clientY / Math.max(window.innerHeight, 1);
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointer, { passive: true });

    if (reduce) {
      draw(0.8);
      return () => {
        window.removeEventListener("resize", resize);
        window.removeEventListener("pointermove", onPointer);
      };
    }

    let raf = 0;
    let last = performance.now();
    let lastDraw = 0;
    let t = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (pausedRef.current || document.hidden) return;
      if (now - lastDraw < 55) return;
      lastDraw = now;
      t += dt;
      const k = 1 - Math.exp(-dt * 3.2);
      state.mx += (state.tx - state.mx) * k;
      state.my += (state.ty - state.my) * k;
      draw(t);
    };
    draw(0);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  return (
    <div className={styles.atmo} aria-hidden="true">
      <canvas ref={glowRef} className={styles.glow} />
      <span className={styles.beamA} />
      <span className={styles.beamB} />
      <span className={styles.grid} />
      <span className={styles.topGlow} />
      <span className={styles.sprocketLeft} />
      <span className={styles.sprocketRight} />
      <span className={styles.vignette} />
    </div>
  );
}
