"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { motion, useInView, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import type { MotionValue } from "framer-motion";
import { TrendingUp } from "lucide-react";
import type { StatItem } from "@/lib/types";
import styles from "./site.module.css";

const POINTS = [
  { month: "Jan", value: 4 },
  { month: "Feb", value: 8 },
  { month: "Mar", value: 14 },
  { month: "Apr", value: 23 },
  { month: "May", value: 35 },
  { month: "Jun", value: 51 },
  { month: "Jul", value: 70 },
  { month: "Aug", value: 92 },
  { month: "Sep", value: 117 },
  { month: "Oct", value: 143 },
  { month: "Nov", value: 165 },
  { month: "Dec", value: 180 },
];

const W = 680;
const H = 300;
const PAD_L = 12;
const PAD_R = 12;
const PAD_T = 18;
const PAD_B = 36;
const MAX_V = 200;
const GRID = [0, 50, 100, 150, 200];

function xAt(index: number) {
  return PAD_L + (index / (POINTS.length - 1)) * (W - PAD_L - PAD_R);
}

function yAt(value: number) {
  return PAD_T + (1 - value / MAX_V) * (H - PAD_T - PAD_B);
}

function smoothPath(points: { x: number; y: number }[]) {
  if (points.length === 0) return "";
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

function GraphDot({
  draw,
  index,
  active,
  reduce,
}: {
  draw: MotionValue<number>;
  index: number;
  active: boolean;
  reduce: boolean | null;
}) {
  const threshold = index / (POINTS.length - 1);
  const appear = useTransform(draw, (v) => (v >= threshold - 0.015 ? 1 : 0));
  return (
    <motion.circle
      cx={xAt(index)}
      cy={yAt(POINTS[index].value)}
      r={active ? 6.5 : 3.6}
      className={active ? styles.graphDotActive : styles.graphDot}
      style={reduce ? { opacity: 1 } : { opacity: appear, scale: appear }}
      initial={false}
    />
  );
}

export default function GrowthGraph({ stats }: { stats: StatItem[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(cardRef, { once: true, margin: "-90px" });
  const [hover, setHover] = useState<number | null>(null);
  const [count, setCount] = useState(reduce ? POINTS[POINTS.length - 1].value : 0);

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start 0.85", "center 0.45"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 110, damping: 26, mass: 0.4 });
  const draw = reduce ? useMotionValue(1) : smooth;
  const clipWidth = useTransform(draw, (v) => Math.max(0, v) * W);

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setCount(POINTS[POINTS.length - 1].value);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const duration = 1400;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setCount(Math.round(POINTS[POINTS.length - 1].value * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, reduce]);

  const geometry = useMemo(() => {
    const pts = POINTS.map((point, index) => ({ x: xAt(index), y: yAt(point.value) }));
    const line = smoothPath(pts);
    const area = `${line} L ${xAt(POINTS.length - 1).toFixed(1)} ${(H - PAD_B).toFixed(1)} L ${xAt(0).toFixed(1)} ${(
      H - PAD_B
    ).toFixed(1)} Z`;
    return { pts, line, area };
  }, []);

  const activeIndex = hover ?? POINTS.length - 1;
  const activePoint = POINTS[activeIndex];

  const updateFromClientX = (clientX: number) => {
    const rect = chartRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    setHover(Math.round(ratio * (POINTS.length - 1)));
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => updateFromClientX(event.clientX);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      setHover((current) => Math.min(POINTS.length - 1, (current ?? POINTS.length - 1) + 1));
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      setHover((current) => Math.max(0, (current ?? POINTS.length - 1) - 1));
    } else if (event.key === "Home") {
      event.preventDefault();
      setHover(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setHover(POINTS.length - 1);
    } else if (event.key === "Escape") {
      setHover(null);
    }
  };

  return (
    <section id="growth" ref={sectionRef} className={styles.growth} aria-labelledby="growth-title">
      <div className={styles.sectionInner}>
        <div className={styles.sectionHead}>
          <div>
            <p className={styles.sectionEyebrow}>
              <span className={styles.sectionNo}>05</span>
              Growth
            </p>
            <h2 id="growth-title" className={styles.sectionTitle}>
              Numbers that climb.
              <span className={styles.sectionTitleMuted}>Month after month.</span>
            </h2>
          </div>
          <p className={styles.sectionNote}>
            <TrendingUp size={15} aria-hidden="true" />
            Cumulative client views · last 12 months
          </p>
        </div>

        <motion.div
          ref={cardRef}
          className={styles.graphCard}
          initial={reduce ? false : { opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className={styles.graphTop}>
            <div>
              <span className={styles.graphLabel}>Client views</span>
              <p className={styles.graphBig}>
                {count}
                <span>M+</span>
              </p>
            </div>
            <div className={styles.graphReadout} aria-live="off">
              <span>{activePoint.month}</span>
              <strong>{activePoint.value}M</strong>
              <em>views</em>
            </div>
          </div>

          <div
            ref={chartRef}
            className={styles.graphChart}
            tabIndex={0}
            role="img"
            aria-label="Cumulative client views over the last 12 months, climbing from 4 million in January to 180 million in December. Use left and right arrow keys to read each month."
            onPointerMove={onPointerMove}
            onPointerLeave={() => setHover(null)}
            onKeyDown={onKeyDown}
          >
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id="growthArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                </linearGradient>
                <clipPath id="growthClip">
                  <motion.rect x="0" y="0" height={H} style={{ width: reduce ? W : clipWidth }} />
                </clipPath>
              </defs>

              {GRID.map((value) => (
                <g key={value}>
                  <line
                    x1={PAD_L}
                    x2={W - PAD_R}
                    y1={yAt(value)}
                    y2={yAt(value)}
                    className={value === 0 ? styles.graphBaseline : styles.graphGrid}
                  />
                  {value % 100 === 0 ? (
                    <text x={PAD_L + 4} y={yAt(value) - 9} className={styles.graphAxisText}>
                      {value === 0 ? "0" : `${value}M`}
                    </text>
                  ) : null}
                </g>
              ))}

              {[0, 3, 6, 9, 11].map((index) => (
                <text
                  key={POINTS[index].month}
                  x={xAt(index)}
                  y={H - 8}
                  textAnchor={index === 0 ? "start" : index === POINTS.length - 1 ? "end" : "middle"}
                  className={styles.graphAxisText}
                >
                  {POINTS[index].month}
                </text>
              ))}

              <g clipPath="url(#growthClip)">
                <path d={geometry.area} fill="url(#growthArea)" />
              </g>

              <motion.path
                d={geometry.line}
                className={styles.graphLine}
                pathLength={1}
                style={{ pathLength: draw }}
              />

              <line
                x1={xAt(activeIndex)}
                x2={xAt(activeIndex)}
                y1={PAD_T}
                y2={H - PAD_B}
                className={styles.graphGuide}
              />

              {POINTS.map((point, index) => (
                <GraphDot key={point.month} draw={draw} index={index} active={index === activeIndex} reduce={reduce} />
              ))}
            </svg>
          </div>

          {stats.length > 0 ? (
            <div className={styles.graphFacts}>
              {stats.map((stat) => (
                <div key={stat.label} className={styles.graphFact}>
                  <strong>{stat.value}</strong>
                  <span>{stat.label}</span>
                </div>
              ))}
            </div>
          ) : null}
        </motion.div>
      </div>
    </section>
  );
}
