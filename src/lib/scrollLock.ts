import { pauseScroll, resumeScroll } from "./scroll";

let locks = 0;
let savedY = 0;
let saved: {
  position: string;
  top: string;
  left: string;
  right: string;
  width: string;
  overflow: string;
  paddingRight: string;
  htmlOverflow: string;
} | null = null;

/** Freezes the page behind a menu or dialog, including iOS momentum and Lenis wheel scroll, and restores the exact scroll position on release. */
export function lockScroll(): () => void {
  if (typeof window === "undefined" || typeof document === "undefined") return () => {};
  if (locks === 0) {
    const body = document.body;
    const html = document.documentElement;
    savedY = window.scrollY || 0;
    saved = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
      overflow: body.style.overflow,
      paddingRight: body.style.paddingRight,
      htmlOverflow: html.style.overflow,
    };
    const scrollbar = window.innerWidth - html.clientWidth;
    pauseScroll();
    html.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${savedY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    body.style.overflow = "hidden";
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
  }
  locks += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    locks = Math.max(0, locks - 1);
    if (locks > 0 || !saved) return;
    const body = document.body;
    const html = document.documentElement;
    body.style.position = saved.position;
    body.style.top = saved.top;
    body.style.left = saved.left;
    body.style.right = saved.right;
    body.style.width = saved.width;
    body.style.overflow = saved.overflow;
    body.style.paddingRight = saved.paddingRight;
    html.style.overflow = saved.htmlOverflow;
    saved = null;
    resumeScroll(savedY);
  };
}
