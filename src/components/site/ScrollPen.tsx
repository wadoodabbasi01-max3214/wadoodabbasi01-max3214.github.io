"use client";

import { useEffect, useRef } from "react";
import styles from "./scrollPen.module.css";

type Pt = { x: number; y: number; len: number };

const STEP = 4;

function toRgb(hex: string, fallback: [number, number, number]): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return fallback;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function clamp01(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function geometry(width: number, startY: number, endY: number): { pts: Pt[]; total: number } {
  const cx = width >= 1240 ? 46 : width >= 760 ? Math.max(22, width * 0.032) : 8;
  const amp = width >= 1240 ? 22 : width >= 760 ? 9 : 2.6;
  const span = Math.max(1, endY - startY);
  const turns = Math.max(4, Math.min(8.5, span / 780));
  const n = Math.max(2, Math.ceil(span / STEP));
  const pts: Pt[] = [];
  let acc = 0;
  let px = cx;
  let py = startY;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const y = startY + t * span;
    const env = Math.pow(Math.sin(Math.PI * t), 0.55);
    const wave =
      0.74 * Math.sin(2 * Math.PI * turns * t - Math.PI / 2) +
      0.26 * Math.sin(2 * Math.PI * turns * 2.13 * t + 0.9);
    const x = cx + amp * env * wave;
    if (i > 0) acc += Math.hypot(x - px, y - py);
    pts.push({ x, y, len: acc });
    px = x;
    py = y;
  }
  return { pts, total: Math.max(1, acc) };
}

function pointAt(pts: Pt[], dist: number): { x: number; y: number; i: number } {
  let lo = 0;
  let hi = pts.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (pts[mid].len <= dist) lo = mid;
    else hi = mid;
  }
  const a = pts[lo];
  const b = pts[Math.min(pts.length - 1, lo + 1)];
  const span = b.len - a.len;
  const f = span > 0 ? clamp01((dist - a.len) / span) : 0;
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, i: lo };
}

export default function ScrollPen({ paused = false }: { paused?: boolean }) {
  const layerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (paused) return;
    const layer = layerRef.current;
    const canvas = canvasRef.current;
    if (!layer || !canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const cs = getComputedStyle(layer);
    const inkRgb = toRgb(cs.getPropertyValue("--ink"), [20, 17, 13]);
    const accentRgb = toRgb(cs.getPropertyValue("--accent"), [232, 67, 27]);
    const ink = (a: number) => `rgba(${inkRgb[0]}, ${inkRgb[1]}, ${inkRgb[2]}, ${a})`;
    const accent = (a: number) => `rgba(${accentRgb[0]}, ${accentRgb[1]}, ${accentRgb[2]}, ${a})`;

    let vw = 0;
    let vh = 0;
    let dpr = 1;
    let pts: Pt[] = [];
    let total = 1;
    let baseW = 2;
    let nibScale = 1;
    let target = 0;
    let shown = 0;
    let raf = 0;
    let lastNow = 0;

    const computeTarget = () => {
      const docH = document.documentElement.scrollHeight;
      const startY = pts.length ? pts[0].y : 0;
      const from = startY - vh * 0.62;
      const to = docH - vh * 0.38 - startY;
      return clamp01((window.scrollY - from) / Math.max(1, to));
    };

    const resize = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      dpr = vw >= 760 ? Math.min(1.25, window.devicePixelRatio || 1) : 1;
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      baseW = vw >= 760 ? 2 : 1.5;
      nibScale = vw >= 760 ? 1 : 0.7;
    };

    const build = (snap: boolean) => {
      resize();
      const docH = document.documentElement.scrollHeight;
      const hero = document.querySelector("[data-zone]") as HTMLElement | null;
      const heroBottom = hero ? hero.getBoundingClientRect().bottom + window.scrollY : vh;
      const startY = Math.max(vh * 0.9, heroBottom - 8);
      const endY = Math.max(startY + 40, docH - 18);
      const g = geometry(vw, startY, endY);
      pts = g.pts;
      total = g.total;
      target = computeTarget();
      if (snap) shown = target;
    };

    const draw = (scrollY: number, p: number) => {
      ctx.clearRect(0, 0, vw, vh);
      if (!pts.length) return;
      const drawn = p * total;
      const top = scrollY - 48;
      const bottom = scrollY + vh + 48;

      if (drawn > 0.5) {
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        const tip = pointAt(pts, drawn);
        const tx = tip.x;
        const ty = tip.y - scrollY;

        // The ink flips to paper-white where the line crosses the dark bands.
        const darkRanges: Array<[number, number]> = [];
        for (const id of ["proof", "closing"]) {
          const el = document.getElementById(id);
          if (!el) continue;
          const r = el.getBoundingClientRect();
          if (r.bottom > top && r.top < bottom) darkRanges.push([r.top, r.bottom]);
        }
        const isDark = (yv: number) => {
          for (let i = 0; i < darkRanges.length; i++) {
            if (yv >= darkRanges[i][0] && yv <= darkRanges[i][1]) return true;
          }
          return false;
        };

        const vis: Array<{ x: number; y: number }> = [];
        for (let i = 0; i < pts.length; i++) {
          const pt = pts[i];
          if (pt.len > drawn) break;
          if (pt.y < top || pt.y > bottom) continue;
          vis.push({ x: pt.x, y: pt.y - scrollY });
        }
        if (ty >= top - 60 && ty <= bottom + 60) vis.push({ x: tx, y: ty });

        if (vis.length > 1) {
          // warm halo under the stroke
          ctx.beginPath();
          ctx.moveTo(vis[0].x, vis[0].y);
          for (let i = 1; i < vis.length; i++) ctx.lineTo(vis[i].x, vis[i].y);
          ctx.strokeStyle = accent(0.1);
          ctx.lineWidth = baseW * 5;
          ctx.stroke();

          // crisp ink, segmented so each stretch matches the surface under it
          let start = 0;
          while (start < vis.length - 1) {
            const dark = isDark((vis[start].y + vis[start + 1].y) / 2);
            let end = start + 1;
            while (end < vis.length - 1 && isDark((vis[end].y + vis[end + 1].y) / 2) === dark) end++;
            ctx.beginPath();
            ctx.moveTo(vis[start].x, vis[start].y);
            for (let i = start + 1; i <= end; i++) ctx.lineTo(vis[i].x, vis[i].y);
            ctx.strokeStyle = dark ? "rgba(240, 232, 218, 0.82)" : ink(0.78);
            ctx.lineWidth = baseW;
            ctx.stroke();
            start = end;
          }
        }

        if (!reduce.matches) {
          const fadeIn = clamp01((p - 0.002) / 0.02);
          const fadeOut = clamp01((0.998 - p) / 0.02);
          const alpha = Math.min(fadeIn, fadeOut);
          if (alpha > 0.01 && tip.y > top && tip.y < bottom) {
            const back = pointAt(pts, Math.max(0, drawn - 14));
            const ang = Math.atan2(tip.y - back.y, tip.x - back.x);
            const vx = tip.x;
            const vy = tip.y - scrollY;
            ctx.save();
            ctx.globalAlpha = alpha;
            // soft brush light at the tip
            const glow = ctx.createRadialGradient(vx, vy, 0, vx, vy, 20 * nibScale);
            glow.addColorStop(0, accent(0.3));
            glow.addColorStop(1, accent(0));
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(vx, vy, 20 * nibScale, 0, Math.PI * 2);
            ctx.fill();

            // fountain nib pointing along the stroke
            ctx.translate(vx, vy);
            ctx.rotate(ang - Math.PI / 2);
            ctx.scale(nibScale, nibScale);
            ctx.beginPath();
            ctx.moveTo(0, 11);
            ctx.bezierCurveTo(4.2, 5, 6, 0, 5.4, -6);
            ctx.bezierCurveTo(5, -10.5, -5, -10.5, -5.4, -6);
            ctx.bezierCurveTo(-6, 0, -4.2, 5, 0, 11);
            ctx.closePath();
            ctx.fillStyle = isDark(ty) ? "rgba(240, 232, 218, 0.95)" : ink(0.95);
            ctx.fill();
            // accent slit + breather hole
            ctx.beginPath();
            ctx.moveTo(0, 8.6);
            ctx.lineTo(0, -1.6);
            ctx.strokeStyle = accent(1);
            ctx.lineWidth = 1.5;
            ctx.lineCap = "round";
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(0, -1.8, 1.9, 0, Math.PI * 2);
            ctx.fillStyle = accent(1);
            ctx.fill();
            // collar
            ctx.beginPath();
            ctx.roundRect(-6.4, -14.2, 12.8, 5.2, 2.2);
            ctx.fillStyle = accent(1);
            ctx.fill();
            ctx.restore();
          }
        }
      }
    };

    const tick = (now: number) => {
      raf = 0;
      const dt = lastNow ? Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000)) : 0.016;
      lastNow = now;
      const sy = window.scrollY;
      target = computeTarget();
      const k = 1 - Math.exp(-dt * 9);
      shown += (target - shown) * k;
      const settled = Math.abs(target - shown) < 0.0003;
      if (settled) shown = target;
      draw(sy, shown);
      if (!settled) raf = requestAnimationFrame(tick);
      else lastNow = 0;
    };

    const kick = () => {
      if (reduce.matches) {
        draw(window.scrollY, 1);
        return;
      }
      if (!raf) {
        lastNow = 0;
        raf = requestAnimationFrame(tick);
      }
    };

    let rebuildRaf = 0;
    const scheduleRebuild = (snap = false) => {
      if (rebuildRaf) return;
      rebuildRaf = requestAnimationFrame(() => {
        rebuildRaf = 0;
        build(snap);
        draw(window.scrollY, reduce.matches ? 1 : shown);
      });
    };

    build(true);
    draw(window.scrollY, reduce.matches ? 1 : shown);

    const onScroll = () => kick();
    const onResize = () => scheduleRebuild(true);
    const onReduce = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      lastNow = 0;
      if (reduce.matches) {
        shown = 1;
        draw(window.scrollY, 1);
      } else {
        shown = computeTarget();
        target = shown;
        draw(window.scrollY, shown);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    reduce.addEventListener?.("change", onReduce);
    const ro = new ResizeObserver(() => scheduleRebuild(false));
    ro.observe(document.body);

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(rebuildRaf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      reduce.removeEventListener?.("change", onReduce);
      ro.disconnect();
    };
  }, [paused]);

  return (
    <div ref={layerRef} className={styles.layer} aria-hidden="true">
      <canvas ref={canvasRef} className={styles.canvas} />
    </div>
  );
}
