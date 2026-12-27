import type { CSSProperties } from "react";
import type { Settings, ThemeId } from "./types";

export type ThemeStyle = CSSProperties & Record<`--${string}`, string | number>;

export type ThemePreset = {
  id: ThemeId;
  name: string;
  mode: "light" | "dark";
  bg: string;
  bgSoft: string;
  surface: string;
  surface2: string;
  text: string;
  muted: string;
  border: string;
  borderStrong: string;
  accent: string;
  onAccent: string;
  card: string;
  swatch: string[];
};

export const DEFAULT_ACCENT = "#0071E3";

export const THEMES: ThemePreset[] = [
  {
    id: "daylight",
    name: "Liquid Light",
    mode: "light",
    bg: "#F5F5F7",
    bgSoft: "#ECECF0",
    surface: "#FFFFFF",
    surface2: "#F2F2F5",
    text: "#1D1D1F",
    muted: "#6E6E73",
    border: "rgba(29, 29, 31, 0.09)",
    borderStrong: "rgba(29, 29, 31, 0.2)",
    accent: "#0071E3",
    onAccent: "#FFFFFF",
    card: "#FFFFFF",
    swatch: ["#F5F5F7", "#FFFFFF", "#1D1D1F", "#0071E3"],
  },
  {
    id: "porcelain",
    name: "Porcelain",
    mode: "light",
    bg: "#F7F5F2",
    bgSoft: "#EFEBE5",
    surface: "#FFFFFF",
    surface2: "#F1EDE7",
    text: "#21201E",
    muted: "#6A655E",
    border: "rgba(33, 32, 30, 0.1)",
    borderStrong: "rgba(33, 32, 30, 0.22)",
    accent: "#1D4ED8",
    onAccent: "#FFFFFF",
    card: "#FFFFFF",
    swatch: ["#F7F5F2", "#FFFFFF", "#21201E", "#1D4ED8"],
  },
  {
    id: "atelier",
    name: "Atelier",
    mode: "light",
    bg: "#F6EFE2",
    bgSoft: "#EDE3D0",
    surface: "#FFFBF3",
    surface2: "#F1E7D4",
    text: "#2B251F",
    muted: "#6B6156",
    border: "rgba(43, 37, 31, 0.12)",
    borderStrong: "rgba(43, 37, 31, 0.24)",
    accent: "#B4532A",
    onAccent: "#FFFFFF",
    card: "#FFFBF3",
    swatch: ["#F6EFE2", "#FFFBF3", "#2B251F", "#B4532A"],
  },
  {
    id: "nocturne",
    name: "Nocturne",
    mode: "dark",
    bg: "#0B0D12",
    bgSoft: "#11141C",
    surface: "#141823",
    surface2: "#1C2231",
    text: "#EDEFF4",
    muted: "#9CA3B5",
    border: "rgba(237, 239, 244, 0.1)",
    borderStrong: "rgba(237, 239, 244, 0.22)",
    accent: "#8B6CFF",
    onAccent: "#0B0D12",
    card: "#141823",
    swatch: ["#0B0D12", "#141823", "#EDEFF4", "#8B6CFF"],
  },
  {
    id: "graphite",
    name: "Graphite",
    mode: "dark",
    bg: "#101113",
    bgSoft: "#17191C",
    surface: "#1B1D21",
    surface2: "#24272C",
    text: "#F2F2F3",
    muted: "#9A9DA4",
    border: "rgba(242, 242, 243, 0.1)",
    borderStrong: "rgba(242, 242, 243, 0.22)",
    accent: "#4DA3FF",
    onAccent: "#08111C",
    card: "#1B1D21",
    swatch: ["#101113", "#1B1D21", "#F2F2F3", "#4DA3FF"],
  },
  {
    id: "midnight",
    name: "Midnight",
    mode: "dark",
    bg: "#0A1224",
    bgSoft: "#0F1A31",
    surface: "#12203B",
    surface2: "#1A2B4C",
    text: "#EAF0FB",
    muted: "#9FB0CE",
    border: "rgba(234, 240, 251, 0.11)",
    borderStrong: "rgba(234, 240, 251, 0.24)",
    accent: "#5BC0FF",
    onAccent: "#04121F",
    card: "#12203B",
    swatch: ["#0A1224", "#12203B", "#EAF0FB", "#5BC0FF"],
  },
];

export function getTheme(id: ThemeId | string | undefined | null): ThemePreset {
  return THEMES.find((theme) => theme.id === id) ?? THEMES[0];
}

export function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
}

export function isHexColor(value: string): boolean {
  return hexToRgb(value) !== null;
}

function channel(value: number): number {
  const s = value / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function luminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const light = Math.max(la, lb);
  const dark = Math.min(la, lb);
  return (light + 0.05) / (dark + 0.05);
}

function rgbToHex(rgb: [number, number, number]): string {
  return (
    "#" +
    rgb
      .map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

function mixHex(hex: string, target: [number, number, number], amount: number): string {
  const rgb = hexToRgb(hex) ?? [0, 0, 0];
  return rgbToHex([
    rgb[0] + (target[0] - rgb[0]) * amount,
    rgb[1] + (target[1] - rgb[1]) * amount,
    rgb[2] + (target[2] - rgb[2]) * amount,
  ]);
}

export function ensureContrast(color: string, bg: string, min: number): string {
  if (!hexToRgb(color) || !hexToRgb(bg)) return color;
  let current = color.toUpperCase();
  if (contrastRatio(current, bg) >= min) return current;
  const darkBg = luminance(bg) < 0.45;
  const target: [number, number, number] = darkBg ? [255, 255, 255] : [0, 0, 0];
  for (let step = 1; step <= 20; step++) {
    current = mixHex(color, target, step * 0.05);
    if (contrastRatio(current, bg) >= min) return current;
  }
  return darkBg ? "#FFFFFF" : "#000000";
}

export function bestInk(bg: string): string {
  const light = contrastRatio("#FFFFFF", bg);
  const dark = contrastRatio("#0B0B0C", bg);
  return light >= dark ? "#FFFFFF" : "#0B0B0C";
}

export const ACCENTS = [
  { id: "liquid-blue", name: "Liquid Blue", hex: "#0071E3" },
  { id: "midnight", name: "Midnight", hex: "#1D4ED8" },
  { id: "graphite", name: "Graphite", hex: "#3A3A3C" },
  { id: "teal", name: "Teal", hex: "#0E8F87" },
  { id: "coral", name: "Coral", hex: "#D9480F" },
  { id: "violet", name: "Violet", hex: "#6E56CF" },
];

export function noirStyle(accentInput?: string): ThemeStyle {
  const accent = accentInput && isHexColor(accentInput) ? accentInput : DEFAULT_ACCENT;
  const accentStrong = mixHex(accent, [0, 0, 0], 0.14);
  const accentText = ensureContrast(mixHex(accent, [255, 255, 255], 0.4), "#05060b", 7);
  return {
    "--bg": "#05060b",
    "--bg-soft": "#0a0e19",
    "--surface": "#101524",
    "--surface-2": "#192035",
    "--text": "#e9edf8",
    "--heading": "#ffffff",
    "--muted": "#aab3ca",
    "--subtle": "#8b95b0",
    "--border": "rgba(255, 255, 255, 0.10)",
    "--border-strong": "rgba(255, 255, 255, 0.22)",
    "--accent": accent,
    "--accent-strong": accentStrong,
    "--accent-text": accentText,
    "--accent-ink": bestInk(accent),
    "--accent-soft": `color-mix(in srgb, ${accent} 22%, transparent)`,
    "--accent-line": `color-mix(in srgb, ${accent} 55%, transparent)`,
    "--accent-2": "#2bb6f0",
    "--accent-3": "#7b6bff",
    "--accent-mint": "#34d3aa",
    "--accent-deep": "#0a4fb0",
    "--accent-violet": "#6b5cff",
    "--grad-glass": "linear-gradient(160deg, rgba(24, 31, 54, 0.86), rgba(10, 14, 27, 0.72))",
    "--glass-bg": "rgba(12, 16, 29, 0.64)",
    "--glass-border": "rgba(255, 255, 255, 0.12)",
    "--shadow-1": "0 1px 2px rgba(0, 0, 0, 0.55), 0 14px 34px -14px rgba(0, 0, 0, 0.7), 0 38px 76px -34px rgba(0, 0, 0, 0.75)",
    "--shadow-2": "0 2px 6px rgba(0, 0, 0, 0.55), 0 28px 64px -18px rgba(0, 0, 0, 0.72), 0 74px 140px -54px rgba(0, 0, 0, 0.85)",
    "--shadow-3": "0 1px 1px rgba(0, 0, 0, 0.45), 0 6px 18px rgba(0, 0, 0, 0.4)",
    "--shadow-glow": `0 34px 96px -30px color-mix(in srgb, ${accent} 70%, transparent)`,
    "--glow": 0.85,
  };
}

export function themeStyle(settings: Pick<Settings, "theme" | "accent" | "glow">): ThemeStyle {
  const theme = getTheme(settings.theme);
  const accent = isHexColor(settings.accent) ? settings.accent : theme.accent;
  const accentText = ensureContrast(accent, theme.bg, 5.2);
  const accentStrong = mixHex(accent, [0, 0, 0], 0.18);
  const heading = theme.mode === "light" ? "#000000" : theme.text;
  return {
    "--bg": theme.bg,
    "--bg-soft": theme.bgSoft,
    "--surface": theme.surface,
    "--surface-2": theme.surface2,
    "--text": theme.text,
    "--heading": heading,
    "--muted": theme.muted,
    "--border": theme.border,
    "--border-strong": theme.borderStrong,
    "--accent": accent,
    "--accent-strong": accentStrong,
    "--accent-text": accentText,
    "--accent-ink": bestInk(accent),
    "--glow": Math.max(0.1, Math.min(1, settings.glow / 100)),
    "--glass-bg": theme.mode === "light" ? "rgba(255, 255, 255, 0.72)" : "rgba(22, 26, 38, 0.72)",
    "--glass-border": theme.mode === "light" ? "rgba(255, 255, 255, 0.85)" : "rgba(255, 255, 255, 0.12)",
  };
}
