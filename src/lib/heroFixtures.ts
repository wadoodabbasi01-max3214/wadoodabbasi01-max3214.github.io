// Sample numbers for the hero "channel pulse" graph and the flying stat cards.
// They are demo data (labelled "sample" in the UI) until real channel analytics are wired in.

export type GrowthMetric = "views" | "ctr" | "subs";

export type GrowthPoint = { label: string; views: number; ctr: number; subs: number };

export type GrowthMetricMeta = {
  id: GrowthMetric;
  label: string;
  unit: string;
  decimals: number;
};

export const GROWTH_POINTS: GrowthPoint[] = [
  { label: "Jan", views: 2.1, ctr: 5.1, subs: 140 },
  { label: "Feb", views: 2.6, ctr: 5.5, subs: 190 },
  { label: "Mar", views: 3.0, ctr: 5.9, subs: 260 },
  { label: "Apr", views: 2.8, ctr: 6.1, subs: 240 },
  { label: "May", views: 3.6, ctr: 6.6, subs: 340 },
  { label: "Jun", views: 4.2, ctr: 7.0, subs: 430 },
  { label: "Jul", views: 5.0, ctr: 7.4, subs: 560 },
  { label: "Aug", views: 4.7, ctr: 7.3, subs: 520 },
  { label: "Sep", views: 5.9, ctr: 8.0, subs: 690 },
  { label: "Oct", views: 6.8, ctr: 8.5, subs: 820 },
  { label: "Nov", views: 7.6, ctr: 8.9, subs: 980 },
  { label: "Dec", views: 8.9, ctr: 9.4, subs: 1180 },
];

export const GROWTH_METRICS: GrowthMetricMeta[] = [
  { id: "views", label: "Views", unit: "K", decimals: 1 },
  { id: "ctr", label: "CTR", unit: "%", decimals: 1 },
  { id: "subs", label: "Subs", unit: "", decimals: 0 },
];

export function metricMeta(metric: GrowthMetric): GrowthMetricMeta {
  return GROWTH_METRICS.find((m) => m.id === metric) ?? GROWTH_METRICS[0];
}

export function formatMetric(metric: GrowthMetric, value: number): string {
  const meta = metricMeta(metric);
  if (metric === "subs") return Math.round(value).toLocaleString("en-US");
  return `${value.toFixed(meta.decimals)}${meta.unit}`;
}

export function metricDelta(metric: GrowthMetric): string {
  const first = GROWTH_POINTS[0][metric];
  const last = GROWTH_POINTS[GROWTH_POINTS.length - 1][metric];
  const diff = last - first;
  if (metric === "ctr") return `+${diff.toFixed(1)} pts`;
  if (metric === "subs") return `+${Math.round(diff).toLocaleString("en-US")}`;
  return `+${diff.toFixed(1)}K`;
}

export type FlyStat = {
  id: "ctr" | "subs" | "views" | "watch";
  label: string;
  value: string;
  delta: string;
  fromX: number;
  fromY: number;
  spin: number;
  spark: number[];
};

export const FLY_STATS: FlyStat[] = [
  {
    id: "ctr",
    label: "Click-through rate",
    value: "9.4%",
    delta: "+2.1 pts",
    fromX: -150,
    fromY: -40,
    spin: -12,
    spark: [4.2, 5.1, 5.6, 6.4, 6.9, 7.6, 8.4, 9.4],
  },
  {
    id: "subs",
    label: "New subscribers",
    value: "+2,480",
    delta: "this month",
    fromX: 150,
    fromY: -30,
    spin: 11,
    spark: [140, 190, 260, 340, 430, 560, 820, 1180],
  },
  {
    id: "views",
    label: "Views",
    value: "48.2K",
    delta: "+24%",
    fromX: -150,
    fromY: 50,
    spin: 10,
    spark: [2.1, 2.6, 3.0, 3.6, 4.2, 5.0, 6.8, 8.9],
  },
  {
    id: "watch",
    label: "Avg. view duration",
    value: "4:12",
    delta: "+0:38",
    fromX: 150,
    fromY: 50,
    spin: -10,
    spark: [2.4, 2.6, 2.9, 3.1, 3.4, 3.7, 3.9, 4.2],
  },
];
