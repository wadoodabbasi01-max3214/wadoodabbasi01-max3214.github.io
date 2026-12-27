import { useMemo } from "react";
import { GROWTH_POINTS } from "@/lib/heroFixtures";
import styles from "./paperHero.module.css";

const W = 320;
const H = 82;
const PADX = 8;
const PADT = 10;
const PADB = 8;

function buildChart() {
  const values = GROWTH_POINTS.map((p) => p.views);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = (max - min) * 0.14 || 1;
  const lo = min - pad;
  const hi = max + pad * 0.5;
  const pts = values.map((v, i) => ({
    x: PADX + (i / (values.length - 1)) * (W - PADX * 2),
    y: PADT + (1 - (v - lo) / (hi - lo)) * (H - PADT - PADB),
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
  const first = pts[0];
  const last = pts[pts.length - 1];
  const area = `${line} L ${last.x.toFixed(2)} ${H} L ${first.x.toFixed(2)} ${H} Z`;
  return { line, area, last };
}

export default function HeroChart({ play = true }: { play?: boolean }) {
  const { line, area, last } = useMemo(buildChart, []);
  return (
    <div className={styles.bgChart} data-play={play ? "true" : "false"} aria-hidden="true">
      <svg viewBox={`0 0 ${W} ${H}`} focusable="false">
        <defs>
          <linearGradient id="heroChartFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#E8431B" stopOpacity="0.16" />
            <stop offset="1" stopColor="#E8431B" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path className={styles.bgArea} d={area} fill="url(#heroChartFill)" />
        <path className={styles.bgLine} d={line} pathLength={1} />
        <circle className={styles.bgDotHalo} cx={last.x} cy={last.y} r={7} />
        <circle className={styles.bgDot} cx={last.x} cy={last.y} r={2.3} />
      </svg>
    </div>
  );
}
