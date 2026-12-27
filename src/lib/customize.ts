import type { CursorStyle, ToolId } from "./types";

export const CURSOR_STYLES: { id: CursorStyle; label: string; hint: string }[] = [
  { id: "glass", label: "Glass lens", hint: "Liquid glass pearl with a light spot." },
  { id: "ring", label: "Ring", hint: "Thin ring with a centre dot." },
  { id: "dot", label: "Dot", hint: "Small crisp dot with a shine." },
  { id: "nib", label: "Pen nib", hint: "Designer pen tool nib." },
  { id: "arrow", label: "Arrow", hint: "Classic pointer in your colour." },
];

export { normalizeCursorStyle } from "./cursorSkin";

export const CURSOR_COLORS = ["#FF5A2B", "#FFB45C", "#8A6BFF", "#4DD8FF", "#FFFFFF"];

export const TOOL_IDS: ToolId[] = [
  "photoshop",
  "illustrator",
  "aftereffects",
  "premiere",
  "lightroom",
  "figma",
  "blender",
];

export const TOOL_LABELS: Record<ToolId, string> = {
  photoshop: "Photoshop",
  illustrator: "Illustrator",
  aftereffects: "After Effects",
  premiere: "Premiere Pro",
  lightroom: "Lightroom",
  figma: "Figma",
  blender: "Blender",
};

export function isCursorStyle(value: unknown): value is CursorStyle {
  return CURSOR_STYLES.some((style) => style.id === value);
}

export function isToolId(value: unknown): value is ToolId {
  return TOOL_IDS.includes(value as ToolId);
}

export function isSafeLogoSrc(value: string): boolean {
  return value.length > 0 && value.length <= 200 && /^\/(?!\/)[A-Za-z0-9/_\-.]+$/.test(value);
}
