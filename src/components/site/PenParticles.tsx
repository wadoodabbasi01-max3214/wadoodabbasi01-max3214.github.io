"use client";

import { useEffect, useRef } from "react";
import styles from "./risoPen.module.css";

type Pt = { x: number; y: number };
type Seg = { a: Pt; c1: Pt; c2: Pt; b: Pt };

// A closed four-anchor Photoshop-style path, in the 440 x 340 frame.
const SEGS: Seg[] = [
  { a: { x: 62, y: 250 }, c1: { x: 96, y: 196 }, c2: { x: 124, y: 134 }, b: { x: 166, y: 104 } },
  { a: { x: 166, y: 104 }, c1: { x: 218, y: 58 }, c2: { x: 290, y: 66 }, b: { x: 320, y: 124 } },
  { a: { x: 320, y: 124 }, c1: { x: 356, y: 176 }, c2: { x: 372, y: 226 }, b: { x: 322, y: 286 } },
  { a: { x: 322, y: 286 }, c1: { x: 268, y: 318 }, c2: { x: 140, y: 316 }, b: { x: 62, y: 250 } },
];

const FULL_D = `M ${SEGS[0].a.x} ${SEGS[0].a.y} ${SEGS.map(
  (s) => `C ${s.c1.x} ${s.c1.y} ${s.c2.x} ${s.c2.y} ${s.b.x} ${s.b.y}`,
).join(" ")} Z`;

const ANCHORS: Pt[] = SEGS.map((s) => s.a);
const HANDLES = ANCHORS.map((_, i) => ({
  incoming: SEGS[(i + SEGS.length - 1) % SEGS.length].c2,
  outgoing: SEGS[i].c1,
}));

const DRAW_MS = 4000;
const FILL_MS = 420;
const HOLD_MS = 1400;
const FADE_MS = 460;
const CYCLE_MS = DRAW_MS + FILL_MS + HOLD_MS + FADE_MS;

const n = (v: number) => v.toFixed(2);
const lerp = (p: Pt, q: Pt, t: number): Pt => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });

function easeInOut(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function splitCubic(s: Seg, t: number) {
  const p01 = lerp(s.a, s.c1, t);
  const p12 = lerp(s.c1, s.c2, t);
  const p23 = lerp(s.c2, s.b, t);
  const p012 = lerp(p01, p12, t);
  const p123 = lerp(p12, p23, t);
  const p = lerp(p012, p123, t);
  return { p01, p012, p, tangent: { x: p123.x - p012.x, y: p123.y - p012.y } };
}

function segString(s: Seg) {
  return ` C ${n(s.c1.x)} ${n(s.c1.y)} ${n(s.c2.x)} ${n(s.c2.y)} ${n(s.b.x)} ${n(s.b.y)}`;
}

function buildPartial(segIndex: number, u: number) {
  const parts = splitCubic(SEGS[segIndex], u);
  let d = `M ${SEGS[0].a.x} ${SEGS[0].a.y}`;
  for (let i = 0; i < segIndex; i++) d += segString(SEGS[i]);
  d += ` C ${n(parts.p01.x)} ${n(parts.p01.y)} ${n(parts.p012.x)} ${n(parts.p012.y)} ${n(parts.p.x)} ${n(parts.p.y)}`;
  const tan = parts.tangent;
  const len = Math.hypot(tan.x, tan.y) || 1;
  return { d, point: parts.p, angle: (Math.atan2(tan.y / len, tan.x / len) * 180) / Math.PI };
}

type PenProps = {
  className?: string;
  paused?: boolean;
  photo?: string;
  initial?: string;
  onPhotoError?: () => void;
  speed?: number;
  once?: boolean;
};

export default function PenParticles({
  className = "",
  paused = false,
  photo,
  initial = "T",
  onPhotoError,
  speed = 1,
  once = false,
}: PenProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const strokeRef = useRef<SVGPathElement>(null);
  const fillRef = useRef<SVGPathElement>(null);
  const maskPathRef = useRef<SVGPathElement>(null);
  const maskBurstRef = useRef<SVGCircleElement>(null);
  const penRef = useRef<SVGGElement>(null);
  const anchorsRef = useRef<SVGGElement>(null);
  const anchorRefs = useRef<(SVGGElement | null)[]>([]);
  const pausedRef = useRef(paused);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const stroke = strokeRef.current;
    const fill = fillRef.current;
    const pen = penRef.current;
    const anchors = anchorsRef.current;
    const maskPath = maskPathRef.current;
    const maskBurst = maskBurstRef.current;
    if (!wrap || !stroke || !fill || !pen || !anchors || !maskPath || !maskBurst) return;
    const sp = speed > 0 ? speed : 1;
    const DRAW_T = DRAW_MS / sp;
    const FILL_T = FILL_MS / sp;
    const HOLD_T = HOLD_MS / sp;
    const FADE_T = FADE_MS / sp;
    const CYCLE_T = DRAW_T + FILL_T + HOLD_T + FADE_T;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const setAnchors = (count: number) => {
      anchorRefs.current.forEach((el, i) => {
        if (!el) return;
        const reached = i < count;
        el.dataset.on = reached ? "true" : "false";
        el.dataset.open = i === count - 1 && count > 0 && count <= SEGS.length ? "true" : "false";
      });
    };

    const paintStatic = () => {
      stroke.setAttribute("d", FULL_D);
      stroke.style.opacity = "1";
      fill.style.opacity = "0.8";
      anchors.style.opacity = "1";
      setAnchors(SEGS.length);
      pen.style.opacity = "0";
      maskPath.setAttribute("d", FULL_D);
      maskBurst.style.opacity = "1";
    };

    if (reduce) {
      paintStatic();
      return;
    }

    let raf = 0;
    let start = performance.now();
    let visible = true;
    let lastApplied = -1;

    const paintFrame = (elapsed: number) => {
      const ct = once
        ? Math.min(Math.max(0, elapsed), DRAW_T + FILL_T + HOLD_T)
        : Math.max(0, elapsed) % CYCLE_T;
      if (ct < DRAW_T) {
        maskBurst.style.opacity = "0";
        const float = Math.max(0, (ct / DRAW_T) * SEGS.length);
        const idx = Math.max(0, Math.min(SEGS.length - 1, Math.floor(float)));
        const u = easeInOut(Math.max(0, Math.min(1, float - idx)));
        const part = buildPartial(idx, u);
        stroke.setAttribute("d", part.d);
        maskPath.setAttribute("d", part.d);
        stroke.style.opacity = "1";
        fill.style.opacity = "0";
        anchors.style.opacity = "1";
        pen.style.opacity = "1";
        pen.setAttribute("transform", `translate(${n(part.point.x)} ${n(part.point.y)}) rotate(${n(part.angle)})`);
        if (lastApplied !== idx) {
          lastApplied = idx;
          setAnchors(idx + 1);
        }
        return;
      }

      if (ct < DRAW_T + FILL_T) {
        const k = (ct - DRAW_T) / FILL_T;
        stroke.setAttribute("d", FULL_D);
        maskPath.setAttribute("d", FULL_D);
        maskBurst.style.opacity = "1";
        stroke.style.opacity = "1";
        fill.style.opacity = n(k * 0.86);
        anchors.style.opacity = "1";
        pen.style.opacity = n(Math.max(0, 1 - k * 1.6));
        if (lastApplied !== SEGS.length) {
          lastApplied = SEGS.length;
          setAnchors(SEGS.length);
        }
        return;
      }

      if (ct < DRAW_T + FILL_T + HOLD_T) {
        maskBurst.style.opacity = "1";
        stroke.setAttribute("d", FULL_D);
        stroke.style.opacity = "1";
        fill.style.opacity = "0.86";
        anchors.style.opacity = "1";
        pen.style.opacity = "0";
        return;
      }

      const k = (ct - DRAW_T - FILL_T - HOLD_T) / FADE_T;
      const o = Math.max(0, 1 - k);
      maskBurst.style.opacity = "1";
      stroke.style.opacity = n(o);
      fill.style.opacity = n(o * 0.86);
      anchors.style.opacity = n(o);
      pen.style.opacity = "0";
    };

    let pausedAt: number | null = null;
    let lastElapsed = 0;

    const frame = (now: number) => {
      if (pausedRef.current) {
        // Freeze the clock while the welcome film covers the hero.
        if (pausedAt === null) pausedAt = now;
        raf = requestAnimationFrame(frame);
        return;
      }
      if (pausedAt !== null) {
        start += now - pausedAt;
        pausedAt = null;
      }
      if (visible) {
        lastElapsed = now - start;
        paintFrame(lastElapsed);
      } else {
        start = now - lastElapsed;
      }
      raf = requestAnimationFrame(frame);
    };

    paintFrame(0);

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        (entries) => {
          visible = entries[0]?.isIntersecting ?? true;
        },
        { threshold: 0.02 },
      );
      io.observe(wrap);
    }

    raf = requestAnimationFrame(frame);

    const restart = () => {
      start = performance.now();
    };
    wrap.addEventListener("pointerdown", restart, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
      wrap.removeEventListener("pointerdown", restart);
    };
  }, []);

  // Soft 3D tilt toward the pointer.
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    const tick = () => {
      cx += (tx - cx) * 0.1;
      cy += (ty - cy) * 0.1;
      wrap.style.setProperty("--pen-rx", `${(-cy * 7).toFixed(2)}deg`);
      wrap.style.setProperty("--pen-ry", `${(cx * 9).toFixed(2)}deg`);
      if (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      const rect = wrap.getBoundingClientRect();
      tx = (event.clientX - rect.left) / rect.width - 0.5;
      ty = (event.clientY - rect.top) / rect.height - 0.5;
      wake();
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      wake();
    };
    wrap.addEventListener("pointermove", onMove, { passive: true });
    wrap.addEventListener("pointerleave", onLeave, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div ref={wrapRef} className={`${styles.wrap} ${className}`}>
      <span className={styles.halo} aria-hidden="true" />
      <span className={styles.grid} aria-hidden="true" />
      <svg
        className={styles.svg}
        viewBox="0 0 440 340"
        role="img"
        aria-label="Animated Photoshop pen tool: it traces a Bezier path, places anchor points and handles, then fills the shape. Click to replay."
      >
        <defs>
          <linearGradient id="penFill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#D6FF3F" stopOpacity="0.46" />
            <stop offset="0.55" stopColor="#D6FF3F" stopOpacity="0.13" />
            <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.04" />
          </linearGradient>
          <linearGradient id="nibMetal" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="0.45" stopColor="#ECE7DB" />
            <stop offset="1" stopColor="#8A8478" />
          </linearGradient>
          <clipPath id="penFaceClip">
            <circle cx="214" cy="186" r="100" />
          </clipPath>
          <mask id="penFaceMask" maskUnits="userSpaceOnUse" x="0" y="0" width="440" height="340">
            <path ref={maskPathRef} d="" fill="none" stroke="#FFFFFF" strokeWidth="200" strokeLinecap="round" strokeLinejoin="round" />
            <circle ref={maskBurstRef} cx="214" cy="186" r="140" fill="#FFFFFF" opacity="0" />
          </mask>
          <filter id="penStrokeGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="penDrop" x="-40%" y="-40%" width="190%" height="190%">
            <feDropShadow dx="0" dy="7" stdDeviation="5" floodColor="#000000" floodOpacity="0.6" />
          </filter>
        </defs>

        <g clipPath="url(#penFaceClip)">
          <rect x="110" y="82" width="208" height="208" fill="#111318" />
          {photo ? (
            <image
              href={photo}
              x="110"
              y="82"
              width="208"
              height="208"
              preserveAspectRatio="xMidYMid slice"
              opacity="0.24"
              style={{ filter: "grayscale(1) brightness(0.7)" }}
            />
          ) : (
            <text
              x="214"
              y="238"
              textAnchor="middle"
              fontSize="150"
              fontWeight="700"
              fill="#D6FF3F"
              opacity="0.24"
              fontFamily="Georgia, 'Times New Roman', serif"
            >
              {initial}
            </text>
          )}
          <g mask="url(#penFaceMask)">
            <rect x="110" y="82" width="208" height="208" fill="#111318" />
            {photo ? (
              <image
                href={photo}
                x="110"
                y="82"
                width="208"
                height="208"
                preserveAspectRatio="xMidYMid slice"
                onError={onPhotoError}
              />
            ) : (
              <text
                x="214"
                y="238"
                textAnchor="middle"
                fontSize="150"
                fontWeight="700"
                fill="#D6FF3F"
                fontFamily="Georgia, 'Times New Roman', serif"
              >
                {initial}
              </text>
            )}
          </g>
          <circle cx="214" cy="186" r="100" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1.5" />
        </g>

        <path className={styles.ghost} d={FULL_D} />
        <path ref={fillRef} className={styles.fill} d={FULL_D} />
        <path ref={strokeRef} className={styles.stroke} d="" filter="url(#penStrokeGlow)" />

        <g ref={anchorsRef} className={styles.anchorGroup}>
          {ANCHORS.map((a, i) => (
            <g
              key={i}
              ref={(el) => {
                anchorRefs.current[i] = el;
              }}
              data-on="false"
              data-open="false"
            >
              <line className={styles.handleLine} x1={a.x} y1={a.y} x2={HANDLES[i].incoming.x} y2={HANDLES[i].incoming.y} />
              <line className={styles.handleLine} x1={a.x} y1={a.y} x2={HANDLES[i].outgoing.x} y2={HANDLES[i].outgoing.y} />
              <circle className={styles.hdot} cx={HANDLES[i].incoming.x} cy={HANDLES[i].incoming.y} r="4" />
              <circle className={styles.hdot} cx={HANDLES[i].outgoing.x} cy={HANDLES[i].outgoing.y} r="4" />
              <rect className={styles.anchor} x={a.x - 5.5} y={a.y - 5.5} width="11" height="11" rx="1.6" />
            </g>
          ))}
        </g>

        <g ref={penRef} className={styles.pen} filter="url(#penDrop)" style={{ opacity: 0 }}>
          <rect x="-61" y="-3.2" width="15" height="6.4" fill="url(#nibMetal)" />
          <circle cx="-71" cy="0" r="11.5" fill="#D6FF3F" />
          <circle cx="-71" cy="0" r="6" fill="#0A0B0E" opacity="0.2" />
          <path
            d="M 0 0 C -10 -2.4 -28 -8.2 -44 -17 C -52 -18.4 -58 -12.4 -60 -4 L -60 4 C -58 12.4 -52 18.4 -44 17 C -28 8.2 -10 2.4 0 0 Z"
            fill="url(#nibMetal)"
            stroke="rgba(10,11,14,0.55)"
            strokeWidth="1"
          />
          <line x1="-4" y1="0" x2="-31" y2="0" stroke="#0A0B0E" strokeWidth="2.2" strokeLinecap="round" opacity="0.78" />
          <circle cx="-38" cy="0" r="6.2" fill="#0A0B0E" />
          <circle cx="-38" cy="0" r="2.4" fill="#D6FF3F" />
          <circle cx="1.5" cy="0" r="5.4" fill="#E4FF7A" className={styles.tipGlow} />
        </g>
      </svg>
    </div>
  );
}
