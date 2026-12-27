"use client";

import Lenis from "lenis";

export type ScrollSnapshot = {
  y: number;
  vh: number;
  progress: number;
  velocity: number;
  zone: number;
  zoneT: number;
  zones: number;
};

export const scrollState: ScrollSnapshot = {
  y: 0,
  vh: 800,
  progress: 0,
  velocity: 0,
  zone: 0,
  zoneT: 0,
  zones: 7,
};

export const pointerState = { x: 0, y: 0, nx: 0, ny: 0, biasX: 0, biasY: 0, dragging: false };

let lenis: Lenis | null = null;
let started = false;
let rafId = 0;
let prevY = 0;
let prevTime = 0;
let zoneRects: { top: number; height: number }[] = [];
let observers: ResizeObserver | null = null;
const listeners = new Set<(snapshot: ScrollSnapshot) => void>();

function measureZones() {
  if (typeof document === "undefined") return;
  const elements = Array.from(document.querySelectorAll<HTMLElement>("[data-zone]"));
  zoneRects = elements.map((el) => {
    const rect = el.getBoundingClientRect();
    return { top: rect.top + window.scrollY, height: Math.max(1, rect.height) };
  });
  scrollState.zones = Math.max(1, zoneRects.length);
  if (observers) observers.disconnect();
  if (typeof ResizeObserver !== "undefined") {
    observers = new ResizeObserver(() => measureZones());
    elements.forEach((el) => observers?.observe(el));
  }
}

function update() {
  const y = window.scrollY;
  const vh = window.innerHeight;
  const max = Math.max(1, document.documentElement.scrollHeight - vh);
  const now = performance.now();
  const dt = Math.max(1, now - prevTime);
  const rawVelocity = (y - prevY) / dt;
  scrollState.velocity += (rawVelocity - scrollState.velocity) * 0.25;
  prevY = y;
  prevTime = now;
  scrollState.y = y;
  scrollState.vh = vh;
  scrollState.progress = Math.min(1, Math.max(0, y / max));
  if (!pointerState.dragging) {
    pointerState.biasX *= 0.93;
    pointerState.biasY *= 0.93;
  }

  if (zoneRects.length) {
    const ref = y + vh * 0.55;
    let zone = 0;
    let zoneT = 0;
    for (let i = 0; i < zoneRects.length; i += 1) {
      const z = zoneRects[i];
      if (ref >= z.top && ref < z.top + z.height) {
        zone = i;
        zoneT = (ref - z.top) / z.height;
        break;
      }
      if (ref >= z.top + z.height) {
        zone = i;
        zoneT = 1;
      } else {
        if (i > 0) {
          zone = i - 1;
          zoneT = 1;
        }
        break;
      }
    }
    scrollState.zone = zone;
    scrollState.zoneT = Math.min(1, Math.max(0, zoneT));
  }

  listeners.forEach((fn) => fn(scrollState));
}

export function subscribeScroll(fn: (snapshot: ScrollSnapshot) => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function scrollToElementTop(target: HTMLElement) {
  const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - margin);
  if (lenis) lenis.scrollTo(top, { immediate: true });
  else window.scrollTo(0, top);
}

export function pauseScroll() {
  lenis?.stop();
}

export function resumeScroll(y: number) {
  if (lenis) {
    lenis.start();
    lenis.scrollTo(y, { immediate: true, force: true });
  } else if (typeof window !== "undefined") {
    window.scrollTo(0, y);
  }
}

export function realignHash() {
  if (typeof window === "undefined") return;
  const hash = window.location.hash;
  if (hash.length < 2) return;
  const target = document.getElementById(hash.slice(1));
  if (target) scrollToElementTop(target);
}

export function initScroll(): () => void {
  if (typeof window === "undefined" || started) return () => {};
  started = true;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!reduce) {
    lenis = new Lenis({
      lerp: 0.085,
      wheelMultiplier: 0.9,
      smoothWheel: true,
      syncTouch: false,
    });
  }

  const onPointer = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    pointerState.x = event.clientX;
    pointerState.y = event.clientY;
    pointerState.nx = (event.clientX / window.innerWidth) * 2 - 1;
    pointerState.ny = -((event.clientY / window.innerHeight) * 2 - 1);
  };

  const scrollToTarget = (target: HTMLElement, smooth: boolean) => {
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    if (smooth && lenis) {
      lenis.scrollTo(target, { duration: 1.35, offset: -margin });
      return;
    }
    scrollToElementTop(target);
  };

  const alignHash = () => {
    const hash = window.location.hash;
    if (hash.length < 2) return;
    const target = document.getElementById(hash.slice(1));
    if (target) scrollToTarget(target, false);
  };

  let touched = false;
  const markTouched = () => {
    touched = true;
  };

  const onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const anchor = (event.target as HTMLElement | null)?.closest?.<HTMLAnchorElement>('a[href^="#"]');
    if (!anchor) return;
    const hash = anchor.getAttribute("href") || "";
    if (hash.length < 2) return;
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    event.preventDefault();
    if (lenis) scrollToTarget(target, true);
    else target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    try {
      history.replaceState(null, "", hash);
    } catch {
      /* ignore */
    }
  };

  let settle = 0;
  const onLoad = () => {
    measureZones();
    if (touched) return;
    alignHash();
    settle = window.setTimeout(() => {
      if (!touched) alignHash();
    }, 500);
  };

  const tick = (time: number) => {
    lenis?.raf(time);
    update();
    rafId = requestAnimationFrame(tick);
  };

  prevY = window.scrollY;
  prevTime = performance.now();
  measureZones();
  update();
  window.addEventListener("pointermove", onPointer, { passive: true });
  window.addEventListener("resize", measureZones);
  document.addEventListener("click", onClick);
  window.addEventListener("wheel", markTouched, { passive: true });
  window.addEventListener("touchstart", markTouched, { passive: true });
  window.addEventListener("keydown", markTouched);
  if (document.readyState === "complete") onLoad();
  else window.addEventListener("load", onLoad);
  rafId = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(rafId);
    window.clearTimeout(settle);
    observers?.disconnect();
    observers = null;
    window.removeEventListener("pointermove", onPointer);
    window.removeEventListener("resize", measureZones);
    document.removeEventListener("click", onClick);
    window.removeEventListener("wheel", markTouched);
    window.removeEventListener("touchstart", markTouched);
    window.removeEventListener("keydown", markTouched);
    window.removeEventListener("load", onLoad);
    lenis?.destroy();
    lenis = null;
    started = false;
  };
}
