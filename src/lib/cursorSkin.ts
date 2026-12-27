import type { CursorStyle } from "./types";

const KNOWN_STYLES: CursorStyle[] = ["glass", "ring", "dot", "nib", "arrow"];
const LEGACY_STYLES: Record<string, CursorStyle> = { gloss: "glass", comet: "ring" };

export function normalizeCursorStyle(value: unknown): CursorStyle {
  if (typeof value === "string" && (KNOWN_STYLES as string[]).includes(value)) return value as CursorStyle;
  if (typeof value === "string" && value in LEGACY_STYLES) return LEGACY_STYLES[value];
  return "glass";
}

export const CURSOR_STYLE_ID = "tf-cursor-skin";
const SAFE_HEX = /^#[0-9a-fA-F]{6}$/;

type Variant = "default" | "hover" | "text";

function halo(color: string) {
  return `<circle cx="16" cy="16" r="14.4" fill="none" stroke="${color}" stroke-opacity="0.6" stroke-width="1.3"/>`;
}

function skinSvg(style: CursorStyle, color: string, variant: Variant): string {
  const open = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">`;
  if (variant === "text") {
    const bar = "M10 5h12M16 5v22M10 27h12";
    return `${open}<path d="${bar}" fill="none" stroke="#ffffff" stroke-opacity="0.9" stroke-width="4.2" stroke-linecap="round"/><path d="${bar}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/></svg>`;
  }
  const ring = variant === "hover" ? halo(color) : "";
  switch (style) {
    case "arrow":
      return `${open}${ring}<path d="M5 3.5v20.2l4.9-4.4 3.4 7.4 3.4-1.5-3.3-7.2h6.6z" fill="${color}" stroke="#ffffff" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
    case "nib":
      return `${open}${ring}<path d="M4 28l4.6-13.2L19.6 4.6l7.8 7.8-10.2 11z" fill="${color}" stroke="#ffffff" stroke-width="1.5" stroke-linejoin="round"/><circle cx="16" cy="15" r="2.4" fill="#070b14" stroke="#ffffff" stroke-width="1.2"/><path d="M16 17.4l-8.4 6.6" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round"/></svg>`;
    case "dot":
      return `${open}${ring}<circle cx="16" cy="16" r="6.6" fill="${color}" stroke="#ffffff" stroke-width="1.4"/><circle cx="13.6" cy="13.6" r="2" fill="#ffffff" fill-opacity="0.9"/></svg>`;
    case "ring":
      return `${open}${ring}<circle cx="16" cy="16" r="8.6" fill="none" stroke="#ffffff" stroke-opacity="0.85" stroke-width="4"/><circle cx="16" cy="16" r="8.6" fill="none" stroke="${color}" stroke-width="2.4"/><circle cx="16" cy="16" r="2" fill="${color}"/></svg>`;
    case "glass":
    default:
      return `${open}<defs><radialGradient id="g" cx="35%" cy="28%" r="80%"><stop offset="0" stop-color="#ffffff" stop-opacity="0.95"/><stop offset="0.35" stop-color="${color}" stop-opacity="0.5"/><stop offset="0.75" stop-color="${color}" stop-opacity="0.14"/><stop offset="1" stop-color="#ffffff" stop-opacity="0.3"/></radialGradient></defs>${ring}<circle cx="16" cy="16" r="11" fill="#000000" fill-opacity="0.28"/><circle cx="16" cy="16" r="10.2" fill="url(#g)" stroke="#ffffff" stroke-width="1.5"/><ellipse cx="12.4" cy="10.8" rx="3.4" ry="2" fill="#ffffff" fill-opacity="0.9" transform="rotate(-32 12.4 10.8)"/></svg>`;
  }
}

function hotspot(style: CursorStyle, size: number): [number, number] {
  const scale = size / 32;
  if (style === "arrow") return [Math.round(5 * scale), Math.round(3.5 * scale)];
  if (style === "nib") return [Math.round(4 * scale), Math.round(28 * scale)];
  return [Math.round(16 * scale), Math.round(16 * scale)];
}

export function cursorUrl(style: CursorStyle, color: string, size: number, variant: Variant): string {
  const svg = skinSvg(style, color, variant);
  const [x, y] = hotspot(style, size);
  const fallback = variant === "text" ? "text" : variant === "hover" ? "pointer" : "auto";
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${x} ${y}, ${fallback}`;
}

export function clampCursorSize(value: unknown): number {
  return Math.round(Math.min(48, Math.max(20, Number(value) || 30)));
}

export function safeCursorColor(value: unknown): string {
  return typeof value === "string" && SAFE_HEX.test(value) ? value : "#C9FF3F";
}

export function buildCursorCss(rawStyle: unknown, rawColor: unknown, rawSize: unknown): { style: CursorStyle; css: string } {
  const style = normalizeCursorStyle(rawStyle);
  const color = safeCursorColor(rawColor);
  const size = clampCursorSize(rawSize);
  const css = `@media (pointer: fine) {
  html[data-cursor-skin],
  html[data-cursor-skin] * { cursor: ${cursorUrl(style, color, size, "default")} !important; }
  html[data-cursor-skin] a,
  html[data-cursor-skin] button,
  html[data-cursor-skin] [role="button"],
  html[data-cursor-skin] summary,
  html[data-cursor-skin] label,
  html[data-cursor-skin] select { cursor: ${cursorUrl(style, color, size, "hover")} !important; }
  html[data-cursor-skin] input:not([type="range"]):not([type="checkbox"]):not([type="radio"]):not([type="color"]),
  html[data-cursor-skin] textarea { cursor: ${cursorUrl(style, color, size, "text")} !important; }
}`;
  return { style, css };
}
