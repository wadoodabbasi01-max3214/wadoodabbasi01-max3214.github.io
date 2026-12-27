export type ThemeId = "nocturne" | "atelier" | "daylight" | "porcelain" | "graphite" | "midnight";

export type CursorStyle = "glass" | "ring" | "dot" | "nib" | "arrow";

export type ToolId =
  | "photoshop"
  | "illustrator"
  | "aftereffects"
  | "premiere"
  | "lightroom"
  | "figma"
  | "blender";

export type WorkItem = {
  id: string;
  title: string;
  category: string;
  image: string;
  headline: string;
  result: string;
  views: string;
  description: string;
  alt: string;
  featured: boolean;
  visible: boolean;
};

export type Comparison = {
  id: string;
  title: string;
  beforeImage: string;
  afterImage: string;
  beforeLabel: string;
  afterLabel: string;
  beforeHeadline: string;
  afterHeadline: string;
  result: string;
  note: string;
  beforeFlat: boolean;
  visible: boolean;
};

export type StatItem = {
  value: string;
  label: string;
};

export type YoutubeItem = {
  id: string;
  title: string;
  channel: string;
  image: string;
  videoUrl: string;
  liveImage?: string;
  views: number;
  ctr: number;
  likes: number;
  duration: string;
  published: string;
  category: string;
  visible: boolean;
};

export type Settings = {
  siteName: string;
  eyebrow: string;
  headline: string;
  headlineAccent: string;
  body: string;
  ctaLabel: string;
  ctaSecondary: string;
  theme: ThemeId;
  accent: string;
  glow: number;
  grain: boolean;
  ribbons: boolean;
  ribbonSpeed: number;
  showReveals: boolean;
  showStats: boolean;
  contactEmail: string;
  contactForm: boolean;
  analytics: boolean;
  footerNote: string;
  stats: StatItem[];
  logo: string;
  intro: boolean;
  cursorEnabled: boolean;
  cursorStyle: CursorStyle;
  cursorSize: number;
  cursorColor: string;
  tools: ToolId[];
};

export type AnalyticsSnapshot = {
  views: number;
  opens: Record<string, number>;
};

export type SiteContent = {
  version: 1;
  settings: Settings;
  work: WorkItem[];
  comparisons: Comparison[];
  youtube: YoutubeItem[];
  updatedAt: string;
};

export type ClientReview = {
  quote: string;
  name: string;
  role: string;
  rating: number;
};

export type UploadResult = { url: string } | { error: string };

export type StorageMode = "cloud" | "disk" | "read-only";
