"use client";

import { useEffect, useRef } from "react";
import styles from "./backdrop.module.css";

type Ripple = { x: number; y: number; born: number };

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export default function Backdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduce = reduceQuery.matches;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let running = false;
    let last = 0;
    let time = 0;
    let scrollNow = 0;
    let scrollTarget = 0;
    const pointer = { x: 0.5, y: 0.3, tx: 0.5, ty: 0.3, inside: false };
    const ripples: Ripple[] = [];
    const dust = Array.from({ length: 54 }, (_, i) => ({
      x: Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1),
      y: Math.abs((Math.sin(i * 78.233) * 12543.123) % 1),
      r: 0.6 + ((i * 37) % 10) / 8,
      sp: 0.25 + ((i * 13) % 10) / 14,
      ph: i * 0.9,
    }));

    const resize = () => {
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      dpr = Math.min(window.devicePixelRatio || 1, vw < 700 ? 1.25 : 1.5);
      w = Math.round(vw * dpr);
      h = Math.round(vh * dpr);
      canvas.width = w;
      canvas.height = h;
      if (reduce) draw(0);
    };

    const draw = (dt: number) => {
      const width = w;
      const height = h;
      const px = pointer.x;
      const py = pointer.y;

      // deep stage base
      const base = ctx.createLinearGradient(0, 0, 0, height);
      base.addColorStop(0, "#07070b");
      base.addColorStop(0.55, "#0a0912");
      base.addColorStop(1, "#050508");
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, width, height);

      // coloured stage washes
      const washes = [
        { x: 0.2 + Math.sin(time * 0.13) * 0.05, y: 0.78, r: 0.62, c: [72, 118, 255], a: 0.16 },
        { x: 0.86 + Math.cos(time * 0.11) * 0.04, y: 0.18, r: 0.55, c: [255, 72, 120], a: 0.1 },
        { x: px, y: py * 0.9, r: 0.62, c: [255, 126, 74], a: pointer.inside ? 0.2 : 0.12 },
      ];
      washes.forEach((o) => {
        const cx = o.x * width;
        const cy = o.y * height;
        const rad = o.r * Math.max(width, height);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        g.addColorStop(0, `rgba(${o.c[0]}, ${o.c[1]}, ${o.c[2]}, ${o.a})`);
        g.addColorStop(0.6, `rgba(${o.c[0]}, ${o.c[1]}, ${o.c[2]}, 0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      });

      // overhead stage beam, sways gently with the pointer and scroll
      const sway = (px - 0.5) * 0.36 + Math.sin(time * 0.18) * 0.05;
      const beamTop = -0.08 * height;
      const beamBottom = height * 1.08;
      const halfTop = 0.07 * width;
      const halfBottom = (0.52 + Math.sin(time * 0.11) * 0.04) * width;
      const beam = ctx.createLinearGradient(0, beamTop, 0, beamBottom);
      beam.addColorStop(0, "rgba(255, 170, 120, 0.2)");
      beam.addColorStop(0.45, "rgba(255, 140, 90, 0.06)");
      beam.addColorStop(1, "rgba(255, 140, 90, 0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(width * (0.5 + sway) - halfTop, beamTop);
      ctx.lineTo(width * (0.5 + sway) + halfTop, beamTop);
      ctx.lineTo(width * (0.5 + sway * 0.5) + halfBottom, beamBottom);
      ctx.lineTo(width * (0.5 + sway * 0.5) - halfBottom, beamBottom);
      ctx.closePath();
      ctx.fill();

      // receding 3D grid floor
      const horizon = height * 0.68;
      const vanishX = width * (0.5 + (px - 0.5) * 0.12);
      ctx.save();
      ctx.strokeStyle = "rgba(170, 190, 255, 0.07)";
      ctx.lineWidth = Math.max(1, dpr * 0.8);
      const rows = 11;
      for (let i = 0; i < rows; i++) {
        const f = (i + ((time * 0.22 + scrollNow * 2) % 1)) / rows;
        const y = horizon + Math.pow(f, 2.3) * (height - horizon) * 1.08;
        if (y > height) continue;
        ctx.globalAlpha = Math.min(1, f * 1.6) * 0.9;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      const cols = 15;
      for (let i = -cols; i <= cols; i++) {
        const bx = vanishX + (i / cols) * width * 1.7;
        ctx.beginPath();
        ctx.moveTo(vanishX + (bx - vanishX) * 0.06, horizon);
        ctx.lineTo(bx, height * 1.02);
        ctx.stroke();
      }
      ctx.restore();

      // horizon glow line
      const horizonGrad = ctx.createLinearGradient(0, 0, width, 0);
      horizonGrad.addColorStop(0, "rgba(255, 130, 80, 0)");
      horizonGrad.addColorStop(0.5, "rgba(255, 150, 100, 0.2)");
      horizonGrad.addColorStop(1, "rgba(255, 130, 80, 0)");
      ctx.fillStyle = horizonGrad;
      ctx.fillRect(0, horizon, width, Math.max(1, dpr));

      // dust drifting up through the beam
      dust.forEach((p) => {
        const rise = (p.y - time * 0.018 * p.sp) % 1;
        const y = ((rise + 1) % 1) * height;
        const x = (p.x + Math.sin(time * 0.25 * p.sp + p.ph) * 0.02) * width;
        const twinkle = 0.4 + 0.6 * Math.sin(time * 1.3 * p.sp + p.ph);
        const near = 1 - Math.min(1, Math.abs(y - horizon) / height);
        ctx.fillStyle = `rgba(255, 214, 190, ${(0.34 * twinkle * (0.4 + near * 0.6)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, p.r * dpr, 0, Math.PI * 2);
        ctx.fill();
      });

      // tap / click ripples
      const now = performance.now();
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        const age = (now - r.born) / 900;
        if (age >= 1) {
          ripples.splice(i, 1);
          continue;
        }
        const radius = (0.04 + age * 0.3) * Math.max(width, height);
        ctx.strokeStyle = `rgba(255, 160, 120, ${(0.5 * (1 - age)).toFixed(3)})`;
        ctx.lineWidth = (1 - age) * 2.2 * dpr + 0.5;
        ctx.beginPath();
        ctx.arc(r.x * width, r.y * height, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (dt > 0) {
        pointer.x = lerp(pointer.x, pointer.tx, Math.min(1, dt * 4));
        pointer.y = lerp(pointer.y, pointer.ty, Math.min(1, dt * 4));
        scrollNow = lerp(scrollNow, scrollTarget, Math.min(1, dt * 3));
      }
    };

    const tick = (now: number) => {
      if (!running) return;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      if (!reduce) time += dt;
      draw(dt);
      if (!reduce) raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (running || reduce) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      scrollTarget = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (reduce) draw(0);
    };
    const onPointerMove = (event: PointerEvent) => {
      pointer.tx = event.clientX / (window.innerWidth || 1);
      pointer.ty = event.clientY / (window.innerHeight || 1);
      pointer.inside = true;
    };
    const onPointerLeave = () => {
      pointer.inside = false;
      pointer.tx = 0.5;
      pointer.ty = 0.3;
    };
    const onPointerDown = (event: PointerEvent) => {
      if (reduce) return;
      ripples.push({
        x: event.clientX / (window.innerWidth || 1),
        y: event.clientY / (window.innerHeight || 1),
        born: performance.now(),
      });
      if (ripples.length > 6) ripples.shift();
    };
    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };
    const onReduceChange = (event: MediaQueryListEvent) => {
      reduce = event.matches;
      if (reduce) stop();
      else start();
      draw(0);
    };

    resize();
    onScroll();
    draw(0);
    start();

    window.addEventListener("resize", resize);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibility);
    reduceQuery.addEventListener("change", onReduceChange);

    return () => {
      stop();
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      reduceQuery.removeEventListener("change", onReduceChange);
    };
  }, []);

  return <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />;
}
