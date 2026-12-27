import { DEFAULT_SETTINGS, DEMO_YOUTUBE } from "./defaults";
import { DEFAULT_ACCENT, isHexColor } from "./theme";
import { isSafeLogoSrc, isToolId, normalizeCursorStyle } from "./customize";
import type { Comparison, CursorStyle, Settings, SiteContent, StatItem, ThemeId, ToolId, WorkItem, YoutubeItem } from "./types";
import { normalizeYoutubeUrl } from "./youtube";

export class ContentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ContentError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown, fallback: string, max: number, label: string, required = false): string {
  if (value === undefined || value === null) {
    if (required) throw new ContentError(`${label} is required.`);
    return fallback;
  }
  if (typeof value !== "string") throw new ContentError(`${label} must be text.`);
  const clean = value.replace(/\s+/g, " ").trim();
  if (required && clean.length === 0) throw new ContentError(`${label} is required.`);
  if (clean.length > max) throw new ContentError(`${label} must be ${max} characters or fewer.`);
  return clean;
}

function multiline(value: unknown, fallback: string, max: number, label: string): string {
  if (value === undefined || value === null) return fallback;
  if (typeof value !== "string") throw new ContentError(`${label} must be text.`);
  const clean = value.replace(/\s+/g, " ").trim();
  if (clean.length > max) throw new ContentError(`${label} must be ${max} characters or fewer.`);
  return clean;
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === "number" && Number.isFinite(value) ? value : fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function imagePath(value: unknown, fallback: string | undefined, label: string): string {
  if (value === undefined || value === null || value === "") {
    if (fallback) return fallback;
    throw new ContentError(`${label} is required.`);
  }
  if (typeof value !== "string") throw new ContentError(`${label} is invalid.`);
  const clean = value.trim();
  const allowed =
    clean.length <= 260 &&
    clean.startsWith("/") &&
    !clean.startsWith("//") &&
    !clean.includes("..") &&
    /^\/[A-Za-z0-9_./-]+$/.test(clean);
  if (!allowed) throw new ContentError(`${label} must be an uploaded image or a bundled asset.`);
  return clean;
}

function safeId(value: unknown, prefix: string): string {
  if (typeof value === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(value)) return value;
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function normalizeWorkItem(input: unknown): WorkItem {
  if (!isRecord(input)) throw new ContentError("Each thumbnail must be an object.");
  return {
    id: safeId(input.id, "w"),
    title: text(input.title, "", 64, "Thumbnail title", true),
    category: text(input.category, "Uncategorised", 24, "Category") || "Uncategorised",
    image: imagePath(input.image, undefined, "Thumbnail image"),
    headline: text(input.headline, "", 34, "Overlay headline"),
    result: text(input.result, "", 18, "Result"),
    views: text(input.views, "", 18, "Views"),
    description: multiline(input.description, "", 260, "Description"),
    alt: text(input.alt, "", 160, "Alt text"),
    featured: bool(input.featured, false),
    visible: bool(input.visible, true),
  };
}

function normalizeComparison(input: unknown, index: number): Comparison {
  if (!isRecord(input)) throw new ContentError("Each reveal must be an object.");
  const before = imagePath(input.beforeImage, undefined, `Reveal ${index + 1} before image`);
  return {
    id: safeId(input.id, "c"),
    title: text(input.title, "", 64, "Reveal title", true),
    beforeImage: before,
    afterImage: imagePath(input.afterImage, before, `Reveal ${index + 1} after image`),
    beforeLabel: text(input.beforeLabel, "Before", 16, "Before label") || "Before",
    afterLabel: text(input.afterLabel, "After", 16, "After label") || "After",
    beforeHeadline: text(input.beforeHeadline, "", 36, "Before headline"),
    afterHeadline: text(input.afterHeadline, "", 34, "After headline"),
    result: text(input.result, "", 18, "Reveal result"),
    note: multiline(input.note, "", 220, "Reveal note"),
    beforeFlat: bool(input.beforeFlat, true),
    visible: bool(input.visible, true),
  };
}

function normalizeStat(input: unknown, index: number): StatItem {
  if (!isRecord(input)) throw new ContentError(`Stat ${index + 1} must be an object.`);
  return {
    value: text(input.value, "", 12, `Stat ${index + 1} value`, true),
    label: text(input.label, "", 40, `Stat ${index + 1} label`, true),
  };
}

function metric(value: unknown, fallback: number, min: number, max: number, label: string): number {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n * 10) / 10));
}

function normalizeYoutubeItem(input: unknown, index: number): YoutubeItem {
  if (!isRecord(input)) throw new ContentError("Each YouTube proof item must be an object.");
  const rawUrl = text(input.videoUrl, "", 320, `YouTube video ${index + 1} URL`);
  const videoUrl = normalizeYoutubeUrl(rawUrl);
  if (videoUrl === null) {
    throw new ContentError(`YouTube video ${index + 1} needs a valid youtube.com or youtu.be video link.`);
  }
  const duration = text(input.duration, "00:00", 8, `YouTube video ${index + 1} duration`);
  if (!/^\d{1,3}:\d{2}$/.test(duration)) {
    throw new ContentError(`YouTube video ${index + 1} duration must look like 12:48.`);
  }
  return {
    id: safeId(input.id, "yt"),
    title: text(input.title, "", 120, `YouTube video ${index + 1} title`, true),
    channel: text(input.channel, "Thumbforge", 40, `YouTube video ${index + 1} channel`) || "Thumbforge",
    image: imagePath(input.image, undefined, `YouTube video ${index + 1} thumbnail`),
    videoUrl,
    views: metric(input.views, 0, 0, 9_999_999_999, `YouTube video ${index + 1} views`),
    ctr: metric(input.ctr, 0, 0, 100, `YouTube video ${index + 1} CTR`),
    likes: metric(input.likes, 0, 0, 999_999_999, `YouTube video ${index + 1} likes`),
    duration,
    published: text(input.published, "Just now", 30, `YouTube video ${index + 1} publish age`) || "Just now",
    category: text(input.category, "General", 24, `YouTube video ${index + 1} category`) || "General",
    visible: bool(input.visible, true),
  };
}

const THEME_IDS: ThemeId[] = ["daylight", "porcelain", "atelier", "nocturne", "graphite", "midnight"];

export function validateSettings(input: unknown, base: Settings = DEFAULT_SETTINGS): Settings {
  if (!isRecord(input)) throw new ContentError("Site settings must be an object.");
  const theme = THEME_IDS.includes(input.theme as ThemeId) ? (input.theme as ThemeId) : base.theme;
  const accentRaw = typeof input.accent === "string" ? input.accent.trim() : base.accent;
  const accent = isHexColor(accentRaw) ? accentRaw.toUpperCase() : DEFAULT_ACCENT;
  const statsInput = Array.isArray(input.stats) ? input.stats : base.stats;
  const stats = statsInput.slice(0, 3).map(normalizeStat);
  const emailRaw = text(input.contactEmail, base.contactEmail, 120, "Contact email");
  if (emailRaw && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw)) {
    throw new ContentError("Contact email does not look like a valid email address.");
  }
  const cursorStyle: CursorStyle =
    input.cursorStyle === undefined ? base.cursorStyle : normalizeCursorStyle(input.cursorStyle);
  const cursorColorRaw = typeof input.cursorColor === "string" ? input.cursorColor.trim() : base.cursorColor;
  const cursorColor = isHexColor(cursorColorRaw) ? cursorColorRaw.toUpperCase() : base.cursorColor;
  const cursorSize = Math.round(clampNumber(input.cursorSize, base.cursorSize, 16, 64));
  const logoRaw = typeof input.logo === "string" ? input.logo.trim() : base.logo;
  const logo = isSafeLogoSrc(logoRaw) ? logoRaw : base.logo;
  const tools: ToolId[] = Array.isArray(input.tools)
    ? Array.from(new Set(input.tools.filter(isToolId))).slice(0, 12)
    : base.tools;
  return {
    siteName: text(input.siteName, base.siteName, 30, "Site name", true),
    eyebrow: text(input.eyebrow, base.eyebrow, 40, "Eyebrow"),
    headline: text(input.headline, base.headline, 48, "Headline") || base.headline,
    headlineAccent: text(input.headlineAccent, base.headlineAccent, 48, "Accent headline"),
    body: multiline(input.body, base.body, 220, "Intro text"),
    ctaLabel: text(input.ctaLabel, base.ctaLabel, 24, "Primary button label") || base.ctaLabel,
    ctaSecondary: text(input.ctaSecondary, base.ctaSecondary, 24, "Secondary button label") || base.ctaSecondary,
    theme,
    accent,
    glow: clampNumber(input.glow, base.glow, 0, 100),
    grain: bool(input.grain, base.grain),
    ribbons: bool(input.ribbons, base.ribbons),
    ribbonSpeed: clampNumber(input.ribbonSpeed, base.ribbonSpeed, 10, 100),
    showReveals: bool(input.showReveals, base.showReveals),
    showStats: bool(input.showStats, base.showStats),
    contactEmail: emailRaw,
    contactForm: bool(input.contactForm, base.contactForm),
    analytics: bool(input.analytics, base.analytics),
    footerNote: text(input.footerNote, base.footerNote, 120, "Footer note"),
    stats,
    logo,
    intro: bool(input.intro, base.intro),
    cursorEnabled: bool(input.cursorEnabled, base.cursorEnabled),
    cursorStyle,
    cursorSize,
    cursorColor,
    tools,
  };
}

export function validateContent(input: unknown): SiteContent {
  if (!isRecord(input)) throw new ContentError("Content must be an object.");
  if (!Array.isArray(input.work)) throw new ContentError("Thumbnails list is missing.");
  if (input.work.length > 300) throw new ContentError("The gallery can hold up to 300 thumbnails.");
  const work = input.work.map(normalizeWorkItem);
  const ids = new Set<string>();
  let featuredSeen = false;
  for (const item of work) {
    if (ids.has(item.id)) throw new ContentError("Two thumbnails share the same id.");
    ids.add(item.id);
    if (item.featured) {
      if (featuredSeen) item.featured = false;
      featuredSeen = true;
    }
  }
  if (input.comparisons !== undefined && !Array.isArray(input.comparisons)) {
    throw new ContentError("Reveals list is invalid.");
  }
  const comparisons = (Array.isArray(input.comparisons) ? input.comparisons : [])
    .slice(0, 2)
    .map(normalizeComparison);
  const youtubeInput = input.youtube === undefined ? DEMO_YOUTUBE : input.youtube;
  if (!Array.isArray(youtubeInput)) throw new ContentError("YouTube proof list is invalid.");
  if (youtubeInput.length > 60) throw new ContentError("The YouTube proof shelf can hold up to 60 videos.");
  const youtube = youtubeInput.map(normalizeYoutubeItem);
  const youtubeIds = new Set<string>();
  for (const item of youtube) {
    if (youtubeIds.has(item.id)) throw new ContentError("Two YouTube proof items share the same id.");
    youtubeIds.add(item.id);
  }
  const settings = validateSettings(input.settings);
  return {
    version: 1,
    settings,
    work,
    comparisons,
    youtube,
    updatedAt: new Date().toISOString(),
  };
}
