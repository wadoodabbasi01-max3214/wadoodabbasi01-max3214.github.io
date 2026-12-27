"use client";

import { useEffect } from "react";
import type { Settings } from "@/lib/types";
import { CURSOR_STYLE_ID, buildCursorCss } from "@/lib/cursorSkin";

export default function GlossCursor({ settings }: { settings: Settings }) {
  useEffect(() => {
    const root = document.documentElement;
    const existing = document.getElementById(CURSOR_STYLE_ID);
    if (existing) existing.remove();
    if (!settings.cursorEnabled) {
      root.removeAttribute("data-cursor-skin");
      return;
    }
    const { style, css } = buildCursorCss(settings.cursorStyle, settings.cursorColor, settings.cursorSize);
    const el = document.createElement("style");
    el.id = CURSOR_STYLE_ID;
    el.textContent = css;
    document.head.appendChild(el);
    root.setAttribute("data-cursor-skin", style);
    return () => {
      el.remove();
      root.removeAttribute("data-cursor-skin");
    };
  }, [settings.cursorEnabled, settings.cursorStyle, settings.cursorColor, settings.cursorSize]);

  return null;
}
