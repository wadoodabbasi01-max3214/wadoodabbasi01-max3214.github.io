"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { TrendingUp } from "lucide-react";
import InkTitle from "./InkTitle";
import ink from "./ink.module.css";
import styles from "./inkGrowth.module.css";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
/* Sample figures: median monthly views per video, in millions, across 24 channels. */
const MILLIONS = [0.38, 0.52, 0.71, 0.96, 1.24, 1.6];

function buildChart(phone: boolean) {
  const W = phone ? 340 : 640;
  const H = phone ? 260 : 260;
  const PAD_X = phone ? 40 : 44;
  const PAD_Y = phone ? 28 : 26;
  const pt = (i: number) => {
    const x = PAD_X + (i / (MILLIONS.length - 1)) * (W - PAD_X * 2);
    const y = H - PAD_Y - (MILLIONS[i] / 2.0) * (H - PAD_Y * 2);
    return { x, y };
  };
  const line = MILLIONS.map((_, i) => {
    const p = pt(i);
    return `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }).join(" ");
  const area = `${line} L ${pt(MILLIONS.length - 1).x} ${H - PAD_Y} L ${pt(0).x} ${H - PAD_Y} Z`;
  return { W, H, PAD_X, PAD_Y, pt, line, area };
}

export default function InkGrowth() {
  const reduce = useReducedMotion() === true;
  const [phone, setPhone] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const sync = () => setPhone(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const chart = useMemo(() => buildChart(phone), [phone]);
  const { W, H, PAD_X, PAD_Y, pt, line, area } = chart;
  const last = pt(MILLIONS.length - 1);

  return (
    <section className={`${ink.section} ${styles.section}`} id="growth" data-zone data-cam-section="growth" aria-label="Channel growth">
      <div className={ink.container}>
        <div className={styles.panel} data-cam-parallax="far">
          <div className={styles.copy} data-cam-parallax="mid">
            <span className={styles.pill}>
              <TrendingUp size={14} aria-hidden="true" />
              Sample · 24 channels
            </span>
            <InkTitle text="How growth can look," accent="in millions." />
            <p className={styles.lead}>
              A sample curve: views per video rising from 0.38M to 1.6M over six months. Your numbers will
              be your own.
            </p>
            <div className={styles.bigStat}>
              <span className={styles.bigNum}>1.6M</span>
              <span className={styles.bigLabel}>sample monthly views per video, month six</span>
            </div>
          </div>

          <div className={styles.chartWrap} data-cam-focus="chart" data-cam-parallax="mid">
            <svg
              key={phone ? "phone" : "desktop"}
              className={styles.chart}
              viewBox={`0 0 ${W} ${H}`}
              preserveAspectRatio="xMidYMid meet"
              role="img"
              aria-label="Sample chart: monthly views per video grow from 0.38 million in January to 1.6 million in June."
            >
              <defs>
                <linearGradient id="growthHolo" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#7cecff" />
                  <stop offset="55%" stopColor="#9c8cff" />
                  <stop offset="100%" stopColor="#ff7be2" />
                </linearGradient>
                <linearGradient id="growthFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7cecff" stopOpacity="0.34" />
                  <stop offset="60%" stopColor="#9c8cff" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="#9c8cff" stopOpacity="0" />
                </linearGradient>
              </defs>

              {[0, 1, 2, 3, 4].map((g) => {
                const y = H - PAD_Y - (g / 4) * (H - PAD_Y * 2);
                return (
                  <g key={g}>
                    <line className={styles.grid} x1={PAD_X} x2={W - PAD_X} y1={y} y2={y} />
                    <text className={styles.axis} x={PAD_X - 8} y={y + 4} textAnchor="end">
                      {g === 0 ? "0M" : `${(g * 0.5).toFixed(1)}M`}
                    </text>
                  </g>
                );
              })}

              <motion.path
                className={styles.area}
                d={area}
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true, amount: 0.35 }}
                transition={{ delay: reduce ? 0 : 0.55, duration: reduce ? 0 : 0.7, ease: "easeOut" }}
              />
              <motion.path
                className={styles.lineGlow}
                d={line}
                pathLength={1}
                initial={{ pathLength: reduce ? 1 : 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true, amount: 0.35 }}
                transition={{ duration: reduce ? 0 : 1.1, ease: [0.22, 1, 0.36, 1] }}
              />
              <motion.path
                className={styles.line}
                d={line}
                pathLength={1}
                initial={{ pathLength: reduce ? 1 : 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true, amount: 0.35 }}
                transition={{ duration: reduce ? 0 : 1.1, ease: [0.22, 1, 0.36, 1] }}
              />

              {MILLIONS.map((m, i) => {
                const p = pt(i);
                return (
                  <motion.g
                    key={MONTHS[i]}
                    initial={reduce ? false : { opacity: 0, scale: 0.4 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true, amount: 0.35 }}
                    transition={{ delay: reduce ? 0 : 0.2 + i * 0.16, duration: reduce ? 0 : 0.35, ease: "backOut" }}
                    style={{ transformOrigin: `${p.x}px ${p.y}px` }}
                  >
                    <circle className={styles.dotHalo} cx={p.x} cy={p.y} r={i === MILLIONS.length - 1 ? 12 : 8} />
                    <circle className={styles.dot} cx={p.x} cy={p.y} r={i === MILLIONS.length - 1 ? 5.5 : 4} />
                    <text className={styles.month} x={p.x} y={H - 8} textAnchor="middle">
                      {MONTHS[i]}
                    </text>
                    <text className={styles.value} x={p.x} y={p.y - 14} textAnchor="middle">
                      {m.toFixed(2)}M
                    </text>
                  </motion.g>
                );
              })}
            </svg>
            <span className={styles.endGlow} style={{ left: `${(last.x / W) * 100}%`, top: `${(last.y / H) * 100}%` }} aria-hidden="true" />
            <p className={styles.caption}>Sample figures, not a client result.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
