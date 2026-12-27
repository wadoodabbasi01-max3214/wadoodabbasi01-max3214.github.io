"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Eye, MousePointerClick, RotateCcw, Timer, TrendingUp, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  FLY_STATS,
  GROWTH_METRICS,
  GROWTH_POINTS,
  formatMetric,
  metricDelta,
  type FlyStat,
  type GrowthMetric,
} from "@/lib/heroFixtures";
import styles from "./heroDashboard.module.css";

const VW = 340;
const VH = 140;
const PADX = 14;
const PADT = 18;
const PADB = 22;

const FLY_ICONS: Record<FlyStat["id"], LucideIcon> = {
  ctr: MousePointerClick,
  subs: Users,
  views: Eye,
  watch: Timer,
};

function buildChart(metric: GrowthMetric) {
  const values = GROWTH_POINTS.map((p) => p[metric]);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = (max - min) * 0.16 || 1;
  const lo = min - pad;
  const hi = max + pad * 0.55;
  const pts = values.map((v, i) => ({
    x: PADX + (i / (values.length - 1)) * (VW - PADX * 2),
    y: PADT + (1 - (v - lo) / (hi - lo)) * (VH - PADT - PADB),
    v,
  }));
  let line = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const loY = Math.min(p1.y, p2.y);
    const hiY = Math.max(p1.y, p2.y);
    const c1y = Math.max(loY, Math.min(hiY, p1.y + (p2.y - p0.y) / 6));
    const c2y = Math.max(loY, Math.min(hiY, p2.y - (p3.y - p1.y) / 6));
    line += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  const base = VH - PADB + 4;
  const area = `${line} L ${pts[pts.length - 1].x.toFixed(2)} ${base} L ${pts[0].x.toFixed(2)} ${base} Z`;
  return { pts, line, area };
}

function useTween(target: number, animate: boolean) {
  const [val, setVal] = useState(target);
  const curRef = useRef(target);

  useEffect(() => {
    if (!animate) {
      curRef.current = target;
      setVal(target);
      return;
    }
    const from = curRef.current;
    if (Math.abs(from - target) < 0.001) return;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 300);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = from + (target - from) * eased;
      curRef.current = next;
      setVal(next);
      if (t < 1) raf = requestAnimationFrame(tick);
      else curRef.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, animate]);

  return val;
}

function sparkPoints(values: number[]) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  return values
    .map((v, i) => `${((i / (values.length - 1)) * 54 + 1).toFixed(1)},${(20 - ((v - min) / span) * 17).toFixed(1)}`)
    .join(" ");
}

export default function HeroDashboard({ play = true }: { play?: boolean }) {
  const reduce = useReducedMotion();
  const [metric, setMetric] = useState<GrowthMetric>("views");
  const [active, setActive] = useState<number | null>(null);
  const [replay, setReplay] = useState(0);
  const plotRef = useRef<HTMLDivElement>(null);

  const chart = useMemo(() => buildChart(metric), [metric]);
  const meta = GROWTH_METRICS.find((m) => m.id === metric) ?? GROWTH_METRICS[0];
  const lastIndex = GROWTH_POINTS.length - 1;
  const idx = active ?? lastIndex;
  const current = chart.pts[idx];
  const point = GROWTH_POINTS[idx];
  const shown = useTween(current.v, play && !reduce);
  const drawKey = `${metric}-${replay}`;
  const dur = reduce ? 0 : 1.15;

  const indexFromX = (clientX: number) => {
    const el = plotRef.current;
    if (!el) return lastIndex;
    const rect = el.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * VW;
    const step = (VW - PADX * 2) / lastIndex;
    return Math.max(0, Math.min(lastIndex, Math.round((x - PADX) / step)));
  };

  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (event.pointerType === "touch") return;
    setActive(indexFromX(event.clientX));
  };

  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    setActive(indexFromX(event.clientX));
  };

  const onPointerLeave = () => setActive(null);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const cur = active ?? lastIndex;
    let next = cur;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = Math.max(0, cur - 1);
    else if (event.key === "ArrowRight" || event.key === "ArrowUp") next = Math.min(lastIndex, cur + 1);
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = lastIndex;
    else return;
    event.preventDefault();
    setActive(next);
  };

  const tipX = Math.min(VW - 26, Math.max(26, current.x));
  const tipY = Math.max(20, current.y - 20);
  const axisIdx = [0, 3, 6, 9, lastIndex];

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <div className={styles.head}>
          <div className={styles.headMain}>
            <span className={styles.tag}>
              <span className={styles.liveDot} aria-hidden="true" />
              Sample
            </span>
            <div className={styles.valueRow}>
              <span className={styles.value} aria-live="off">
                {formatMetric(metric, shown)}
              </span>
              <span className={styles.caption}>
                {point.label} · {meta.label}
              </span>
            </div>
          </div>
          <button
            type="button"
            className={styles.replayBtn}
            onClick={() => setReplay((v) => v + 1)}
            aria-label="Replay chart animation"
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span className={styles.srOnly}>Replay chart animation</span>
          </button>
        </div>

        <div className={styles.chips}>
          <div className={styles.chipRow} role="group" aria-label="Choose a metric">
            {GROWTH_METRICS.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`${styles.chip} ${metric === m.id ? styles.chipOn : ""}`}
                aria-pressed={metric === m.id}
                onClick={() => setMetric(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
          <span className={styles.delta}>
            <TrendingUp size={12} aria-hidden="true" />
            {metricDelta(metric)}
          </span>
        </div>

        <div
          ref={plotRef}
          className={styles.plot}
          role="slider"
          tabIndex={0}
          aria-label="Scrub the sample channel growth over the year"
          aria-valuemin={0}
          aria-valuemax={lastIndex}
          aria-valuenow={idx}
          aria-valuetext={`${point.label}: ${formatMetric(metric, current.v)} ${meta.label}`}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
        >
          <svg
            className={styles.svg}
            viewBox={`0 0 ${VW} ${VH}`}
            aria-hidden="true"
            onPointerMove={onPointerMove}
            onPointerDown={onPointerDown}
            onPointerLeave={onPointerLeave}
          >
            <defs>
              <linearGradient id="heroArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#D6FF3F" stopOpacity="0.34" />
                <stop offset="1" stopColor="#D6FF3F" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="heroLine" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#E4FF7A" />
                <stop offset="1" stopColor="#D6FF3F" />
              </linearGradient>
              <filter id="heroLineGlow" x="-20%" y="-40%" width="140%" height="180%">
                <feGaussianBlur stdDeviation="3" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {[0.22, 0.5, 0.78].map((f) => (
              <line
                key={f}
                x1={PADX}
                x2={VW - PADX}
                y1={PADT + (VH - PADT - PADB) * f}
                y2={PADT + (VH - PADT - PADB) * f}
                stroke="rgba(255,255,255,0.08)"
                strokeDasharray="2 5"
              />
            ))}

            <motion.path
              key={`area-${drawKey}`}
              d={chart.area}
              fill="url(#heroArea)"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: reduce ? 0 : 0.45 }}
            />

            <motion.path
              key={`line-${drawKey}`}
              d={chart.line}
              fill="none"
              stroke="url(#heroLine)"
              strokeWidth="2.6"
              strokeLinecap="round"
              filter="url(#heroLineGlow)"
              initial={reduce ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: dur, ease: [0.16, 1, 0.3, 1] }}
            />

            {chart.pts.map((p, i) => (
              <motion.circle
                key={`${drawKey}-${i}`}
                cx={p.x}
                cy={p.y}
                r={i === idx ? 4 : 2.4}
                fill={i === idx ? "#E4FF7A" : "#0A0B0E"}
                stroke={i === idx ? "#0A0B0E" : "#D6FF3F"}
                strokeWidth={i === idx ? 2 : 1.6}
                style={{ transformBox: "fill-box", transformOrigin: "center" }}
                initial={reduce ? false : { scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: i === idx ? 1 : 0.9 }}
                transition={{
                  delay: reduce ? 0 : 0.3 + (i / lastIndex) * dur * 0.85,
                  type: "spring",
                  stiffness: 320,
                  damping: 18,
                }}
              />
            ))}

            <line
              x1={current.x}
              x2={current.x}
              y1={PADT - 6}
              y2={VH - PADB + 2}
              stroke="rgba(214,255,63,0.45)"
              strokeDasharray="3 4"
            />

            <g transform={`translate(${tipX.toFixed(1)} ${tipY.toFixed(1)})`} className={styles.tip}>
              <rect x="-27" y="-11" width="54" height="22" rx="7" fill="#0A0B0E" stroke="rgba(214,255,63,0.55)" strokeWidth="1" />
              <text x="0" y="3.6" textAnchor="middle" fontSize="10" fontWeight="600" fill="#FFFFFF">
                {formatMetric(metric, current.v)}
              </text>
            </g>

            {axisIdx.map((i, n) => (
              <text
                key={i}
                x={chart.pts[i].x}
                y={VH - 5}
                textAnchor={n === 0 ? "start" : n === axisIdx.length - 1 ? "end" : "middle"}
                fontSize="9.5"
                fill="rgba(210,204,193,0.72)"
              >
                {GROWTH_POINTS[i].label}
              </text>
            ))}
          </svg>
        </div>
      </div>

      <ul className={styles.field} aria-label="Sample channel stats">
        {FLY_STATS.map((stat, i) => {
          const Icon = FLY_ICONS[stat.id];
          return (
            <li
              key={stat.id}
              className={`${styles.fly} ${styles[`fly_${stat.id}`]}`}
              style={
                {
                  "--fx": `${stat.fromX}px`,
                  "--fy": `${stat.fromY}px`,
                  "--fspin": `${stat.spin}deg`,
                  "--fdelay": reduce ? "0s" : `${0.42 + i * 0.13}s`,
                  animationPlayState: reduce || play ? "running" : "paused",
                } as CSSProperties
              }
            >
              <span className={styles.float}>
                <span className={styles.flyIcon} aria-hidden="true">
                  <Icon size={15} strokeWidth={2} />
                </span>
                <span className={styles.flyText}>
                  <span className={styles.flyLabel}>{stat.label}</span>
                  <span className={styles.flyValues}>
                    <strong>{stat.value}</strong>
                    <em>{stat.delta}</em>
                  </span>
                </span>
                <svg className={styles.spark} viewBox="0 0 56 22" aria-hidden="true">
                  <polyline
                    points={sparkPoints(stat.spark)}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
