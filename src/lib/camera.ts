export type CameraQuality = "high" | "balanced" | "lite";

export type CameraSceneId =
  | "hero"
  | "reveals"
  | "proof"
  | "process"
  | "growth"
  | "work"
  | "closing"
  | "reel";

export interface CameraScene {
  id: CameraSceneId;
  label: string;
  lens: number;
  aperture: string;
  distance: number;
  zoom: number;
  roll: number;
  yaw: number;
  pitch: number;
  push: number;
  dof: number;
  exposure: number;
  grid: number;
  lensStrength: number;
}

export const CAMERA_SCENES: Record<CameraSceneId, CameraScene> = {
  hero: {
    id: "hero",
    label: "Opening shot",
    lens: 24,
    aperture: "f/1.8",
    distance: 1.15,
    zoom: 0.038,
    roll: 0.72,
    yaw: 0.95,
    pitch: 0.62,
    push: 0.92,
    dof: 0.96,
    exposure: 0.04,
    grid: 0.44,
    lensStrength: 1.3,
  },
  reveals: {
    id: "reveals",
    label: "Before / after",
    lens: 50,
    aperture: "f/2.0",
    distance: 0.92,
    zoom: 0.024,
    roll: 0.3,
    yaw: 0.52,
    pitch: 0.36,
    push: 0.64,
    dof: 1,
    exposure: 0,
    grid: 0.24,
    lensStrength: 1,
  },
  proof: {
    id: "proof",
    label: "Live proof",
    lens: 35,
    aperture: "f/2.8",
    distance: 1.38,
    zoom: 0.02,
    roll: 0.24,
    yaw: 0.56,
    pitch: 0.35,
    push: 0.58,
    dof: 0.88,
    exposure: 0.01,
    grid: 0.22,
    lensStrength: 1.04,
  },
  process: {
    id: "process",
    label: "The process",
    lens: 40,
    aperture: "f/2.4",
    distance: 1.08,
    zoom: 0.022,
    roll: 0.26,
    yaw: 0.52,
    pitch: 0.36,
    push: 0.68,
    dof: 0.92,
    exposure: 0,
    grid: 0.2,
    lensStrength: 0.98,
  },
  growth: {
    id: "growth",
    label: "Growth curve",
    lens: 85,
    aperture: "f/2.0",
    distance: 1.75,
    zoom: 0.03,
    roll: 0.34,
    yaw: 0.44,
    pitch: 0.3,
    push: 0.74,
    dof: 1,
    exposure: 0.02,
    grid: 0.27,
    lensStrength: 1.08,
  },
  work: {
    id: "work",
    label: "The portfolio",
    lens: 35,
    aperture: "f/2.2",
    distance: 1.28,
    zoom: 0.016,
    roll: 0.22,
    yaw: 0.58,
    pitch: 0.38,
    push: 0.52,
    dof: 0.9,
    exposure: 0.01,
    grid: 0.2,
    lensStrength: 0.96,
  },
  closing: {
    id: "closing",
    label: "Closing shot",
    lens: 50,
    aperture: "f/1.8",
    distance: 1,
    zoom: 0.034,
    roll: 0.44,
    yaw: 0.56,
    pitch: 0.4,
    push: 0.82,
    dof: 1,
    exposure: 0.03,
    grid: 0.28,
    lensStrength: 1.12,
  },
  reel: {
    id: "reel",
    label: "Contact sheet",
    lens: 70,
    aperture: "f/4.0",
    distance: 1.55,
    zoom: 0.02,
    roll: 0.18,
    yaw: 0.44,
    pitch: 0.28,
    push: 0.48,
    dof: 0.66,
    exposure: 0,
    grid: 0.16,
    lensStrength: 0.82,
  },
};

export const FOCUS_KINDS = [
  "thumb",
  "video",
  "tile",
  "frame",
  "chart",
  "step",
  "cta",
  "nav",
  "heading",
  "stat",
  "field",
  "panel",
] as const;

export type FocusKind = (typeof FOCUS_KINDS)[number];

export interface FocusRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface FocusBracket {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FocusView {
  rect: FocusRect;
  bracket: FocusBracket;
  kind: string;
  label: string;
  aperture: string;
  ratio: number;
}

export interface CameraFrame {
  x: number;
  y: number;
  vx: number;
  vy: number;
  yaw: number;
  pitch: number;
  roll: number;
  zoom: number;
  push: number;
  fov: number;
  focusDistance: number;
  focusProgress: number;
  focusStrength: number;
  locked: boolean;
  dof: number;
  ca: number;
  distortion: number;
  exposure: number;
  pulse: number;
  motion: number;
  scroll: number;
  sectionProgress: number;
  sectionId: CameraSceneId;
  sectionIndex: number;
  lens: number;
  aperture: string;
  sceneLabel: string;
  grid: number;
  hud: number;
  time: number;
  quality: CameraQuality;
  active: boolean;
  pointerX: number;
  pointerY: number;
  focus: FocusView | null;
  focusKind: string;
  /** Dynamic fisheye amount (section base boosted by motion, focus and transitions). */
  lensStrength: number;
  /** Focus dolly component of zoom. */
  dolly: number;
  /** Slow focus-breathing oscillation in [-1, 1]. */
  breathe: number;
  /** 1 right after a section change, decays to 0. */
  transition: number;
  /** Focused subject centre in viewport fractions (x right, y down). */
  focusX: number;
  focusY: number;
  /** Focused subject area as a fraction of the viewport. */
  focusSize: number;
  /** Combined pointer + scroll speed in [0, 1.5]. */
  speed: number;
  /** 1 when the rig is settled and coasting. */
  idle: boolean;
  reduced: boolean;
}

export function createCameraFrame(): CameraFrame {
  return {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    yaw: 0,
    pitch: 0,
    roll: 0,
    zoom: CAMERA_SCENES.hero.zoom,
    push: CAMERA_SCENES.hero.push * 0.55,
    fov: 44,
    focusDistance: CAMERA_SCENES.hero.distance,
    focusProgress: 0,
    focusStrength: 0,
    locked: false,
    dof: 0.5,
    ca: 0.55,
    distortion: 1,
    exposure: CAMERA_SCENES.hero.exposure,
    pulse: 0,
    motion: 0,
    scroll: 0,
    sectionProgress: 0,
    sectionId: "hero",
    sectionIndex: 0,
    lens: CAMERA_SCENES.hero.lens,
    aperture: CAMERA_SCENES.hero.aperture,
    sceneLabel: CAMERA_SCENES.hero.label,
    grid: CAMERA_SCENES.hero.grid,
    hud: 0,
    time: 0,
    quality: "balanced",
    active: false,
    pointerX: 0,
    pointerY: 0,
    focus: null,
    focusKind: "",
    lensStrength: CAMERA_SCENES.hero.lensStrength,
    dolly: 0,
    breathe: 0,
    transition: 0,
    focusX: 0.5,
    focusY: 0.5,
    focusSize: 0,
    speed: 0,
    idle: true,
    reduced: false,
  };
}

/** Live camera state written by the engine on each painted frame; canvas renderers are called from the same loop. */
export const cameraFrame: CameraFrame = createCameraFrame();

export const DEFAULT_SCENE: CameraScene = CAMERA_SCENES.hero;

export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

export function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * Math.max(0, dt)));
}

export function springStep(
  position: number,
  velocity: number,
  target: number,
  stiffness: number,
  damping: number,
  dt: number,
): [number, number] {
  const step = clamp(dt, 0.001, 1 / 30);
  const force = (target - position) * stiffness - velocity * damping;
  const nextVelocity = velocity + force * step;
  const nextPosition = position + nextVelocity * step;
  return [nextPosition, nextVelocity];
}

export function smoothstep(value: number): number {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(value: number): number {
  const t = clamp(value, 0, 1);
  return 1 - Math.pow(1 - t, 3);
}

export function normalizeAperture(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (/^f\/\d(\.\d+)?$/i.test(trimmed)) return `f/${trimmed.replace(/^f\//i, "")}`;
  const numeric = Number(trimmed);
  if (Number.isFinite(numeric) && numeric > 0) return `f/${numeric.toFixed(1).replace(/\.0$/, "")}`;
  return fallback;
}

export interface SectionSlice {
  top: number;
  height: number;
}

export function locateSection(
  sections: SectionSlice[],
  scrollY: number,
  viewportHeight: number,
): { index: number; progress: number } {
  if (!sections.length) return { index: 0, progress: 0 };
  const focusLine = scrollY + viewportHeight * 0.52;
  for (let i = 0; i < sections.length; i += 1) {
    const section = sections[i];
    const end = section.top + section.height;
    if (focusLine < end) {
      const raw = (focusLine - section.top) / Math.max(1, section.height);
      return { index: i, progress: clamp(raw, 0, 1) };
    }
  }
  return { index: sections.length - 1, progress: 1 };
}

export function focusDistanceFor(
  rect: FocusRect,
  viewportW: number,
  viewportH: number,
  scene: Pick<CameraScene, "distance">,
): number {
  const width = Math.max(1, viewportW);
  const height = Math.max(1, viewportH);
  const areaRatio = (Math.max(1, rect.width) * Math.max(1, rect.height)) / (width * height);
  const sizeNorm = Math.sqrt(clamp(areaRatio, 0, 1));
  const sizePart = 1 - clamp(sizeNorm / 0.42, 0, 1);
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const offsetX = Math.abs(cx - width / 2) / (width / 2);
  const offsetY = Math.abs(cy - height / 2) / (height / 2);
  const aspectPenalty = rect.width / Math.max(1, rect.height) > 2.1 ? 0.12 : 0;
  const distance = scene.distance + sizePart * 1.55 + offsetX * 0.42 + offsetY * 0.26 + aspectPenalty;
  return clamp(Math.round(distance * 100) / 100, 0.35, 6);
}

export function bracketFor(rect: FocusRect, viewportW: number, viewportH: number, pad = 12): FocusBracket {
  const marginX = 12;
  const marginTop = 46;
  const marginBottom = 12;
  const minLeft = clamp(rect.left - pad, marginX, Math.max(marginX, viewportW - marginX));
  const minTop = clamp(rect.top - pad, marginTop, Math.max(marginTop, viewportH - marginBottom));
  const maxRight = clamp(rect.left + rect.width + pad, marginX, Math.max(marginX, viewportW - marginX));
  const maxBottom = clamp(rect.top + rect.height + pad, marginTop, Math.max(marginTop, viewportH - marginBottom));
  const minW = Math.min(64, Math.max(0, viewportW - marginX * 2));
  const minH = Math.min(46, Math.max(0, viewportH - marginTop - marginBottom));
  let w = Math.max(minW, maxRight - minLeft);
  let h = Math.max(minH, maxBottom - minTop);
  w = Math.min(w, Math.max(0, viewportW - marginX * 2));
  h = Math.min(h, Math.max(0, viewportH - marginTop - marginBottom));
  let x = minLeft;
  let y = minTop;
  if (maxRight - minLeft < minW) x = maxRight - minW;
  if (maxBottom - minTop < minH) y = maxBottom - minH;
  x = clamp(x, marginX, Math.max(marginX, viewportW - marginX - w));
  y = clamp(y, marginTop, Math.max(marginTop, viewportH - marginBottom - h));
  return { x, y, w, h };
}

export function formatFocusDistance(distance: number): string {
  return `${clamp(distance, 0, 99).toFixed(2)} m`;
}

export function formatTimecode(seconds: number): string {
  const total = Math.max(0, seconds);
  const hours = Math.floor(total / 3600) % 24;
  const minutes = Math.floor(total / 60) % 60;
  const secs = Math.floor(total) % 60;
  const frames = Math.floor((total % 1) * 25);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(secs)}:${pad(frames)}`;
}

export function magneticOffset(
  pointerX: number,
  pointerY: number,
  rect: FocusRect,
  strength = 1,
): { x: number; y: number; rx: number; ry: number } {
  const nx = clamp((pointerX - (rect.left + rect.width / 2)) / Math.max(1, rect.width / 2), -1.4, 1.4);
  const ny = clamp((pointerY - (rect.top + rect.height / 2)) / Math.max(1, rect.height / 2), -1.4, 1.4);
  const s = clamp(strength, 0, 2);
  return {
    x: Number((nx * 11 * s).toFixed(2)),
    y: Number((ny * 7 * s).toFixed(2)),
    rx: Number((-ny * 5.5 * s).toFixed(2)),
    ry: Number((nx * 7.5 * s).toFixed(2)),
  };
}

export function pickQuality(input: {
  cores: number;
  memory?: number;
  coarse: boolean;
  reduce: boolean;
  dpr: number;
  width: number;
}): CameraQuality {
  if (input.reduce) return "balanced";
  if (input.cores <= 2) return "lite";
  if (input.memory !== undefined && input.memory > 0 && input.memory <= 2) return "lite";
  if (input.coarse || input.width < 720) return "balanced";
  if (input.cores >= 8 && input.dpr >= 1 && (input.memory === undefined || input.memory >= 4)) return "high";
  return "balanced";
}

export function degradeQuality(current: CameraQuality, averageFrameMs: number): CameraQuality {
  if (averageFrameMs >= 40) return "lite";
  if (averageFrameMs >= 26) return current === "high" ? "balanced" : current;
  return current;
}

export function defaultFocusLabel(kind: string): string {
  switch (kind) {
    case "thumb":
      return "Cover";
    case "video":
      return "Video card";
    case "tile":
      return "Portfolio tile";
    case "frame":
      return "Comparison";
    case "chart":
      return "Growth chart";
    case "step":
      return "Process step";
    case "cta":
      return "Action";
    case "nav":
      return "Navigation";
    case "heading":
      return "Headline";
    case "stat":
      return "Live metric";
    case "field":
      return "Field";
    case "panel":
      return "Panel";
    default:
      return "Subject";
  }
}

export function sceneFor(id: string | undefined | null): CameraScene {
  if (id && id in CAMERA_SCENES) return CAMERA_SCENES[id as CameraSceneId];
  return DEFAULT_SCENE;
}

interface SectionEntry extends SectionSlice {
  el: HTMLElement;
  id: CameraSceneId;
  scene: CameraScene;
}

export interface EngineOptions {
  reduced?: boolean;
}

export type FrameRenderer = (frame: CameraFrame, now: number, dt: number) => void;
type FrameListener = (frame: CameraFrame) => void;
type QualityListener = (quality: CameraQuality) => void;

const IDLE_PAINT_MS = 66;

const FOCUS_SELECTOR = "[data-cam-focus]";
const MAGNETIC_SELECTOR = "[data-cam-magnetic]";

const FOCUS_WEIGHTS: Record<string, number> = {
  tile: 1,
  thumb: 1,
  frame: 1,
  video: 1,
  chart: 0.3,
  panel: 0.34,
  heading: 0.2,
  stat: 0.26,
  step: 0.24,
  field: 0.2,
  cta: 0.18,
  nav: 0.05,
};

export function focusWeightFor(kind: string): number {
  return FOCUS_WEIGHTS[kind] ?? 0.2;
}

function hash1(n: number, seed: number): number {
  const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function noise1(t: number, seed: number): number {
  const i = Math.floor(t);
  const f = t - i;
  const u = f * f * (3 - 2 * f);
  const a = hash1(i, seed) * 2 - 1;
  const b = hash1(i + 1, seed) * 2 - 1;
  return a + (b - a) * u;
}

/** Smooth, aperiodic handheld drift made of two octaves of value noise. */
export function organic(t: number, seed: number): number {
  return noise1(t * 0.27, seed) * 0.68 + noise1(t * 0.74, seed + 17.3) * 0.32;
}

class CameraEngine {
  stage: HTMLElement | null = null;
  ac: AbortController | null = null;
  ro: ResizeObserver | null = null;
  sections: SectionEntry[] = [];
  raf = 0;
  running = false;
  paused = false;
  connected = false;
  reduce = false;
  coarse = false;
  quality: CameraQuality = "balanced";
  vw = 1;
  vh = 1;
  scrollY = 0;
  maxScroll = 1;
  needMeasure = true;
  time = 0;
  lastTick = 0;
  lastPaint = 0;
  activeUntil = 0;
  idle = true;

  // pointer
  ptrX = 0;
  ptrY = 0;
  ptrNX = 0;
  ptrNY = 0;
  ptrNXTarget = 0;
  ptrNYTarget = 0;
  ptrVX = 0;
  ptrVY = 0;
  ptrSpeed = 0;
  ptrLastX = 0;
  ptrLastY = 0;
  ptrLastT = 0;
  pointerSeen = false;
  touching = false;
  clickId = 0;
  clickX = 0;
  clickY = 0;

  // camera aim spring
  aimX = 0;
  aimY = 0;
  aimVX = 0;
  aimVY = 0;

  // organic sway
  swayX = 0;
  swayY = 0;
  swayRoll = 0;

  // scroll and scene blend
  prevScrollY = 0;
  scrollVel = 0;
  scrollSmooth = 0;
  sectionIndex = 0;
  sectionProgress = 0;
  transition = 0;
  transitionDir = 1;
  mZoom = DEFAULT_SCENE.zoom;
  mRoll = DEFAULT_SCENE.roll;
  mYaw = DEFAULT_SCENE.yaw;
  mPitch = DEFAULT_SCENE.pitch;
  mPush = DEFAULT_SCENE.push;
  mDof = DEFAULT_SCENE.dof;
  mExposure = DEFAULT_SCENE.exposure;
  mDistance = DEFAULT_SCENE.distance;
  mLens = DEFAULT_SCENE.lensStrength;
  mDolly = 0;

  // focus
  focusEl: HTMLElement | null = null;
  focusGroup: HTMLElement | null = null;
  focusKind = "";
  focusW = 0;
  focusCX = 0;
  focusCY = 0;
  focusSize = 0;
  focusRect: FocusRect | null = null;
  focusProgress = 0;
  focusVel = 0;
  focusStrength = 0;
  focusBreathe = 0;
  focusLocalX = 0;
  focusLocalY = 0;
  focusTiltX = 0;
  focusTiltY = 0;
  focusElScale = 1;
  focusRefreshAt = 0;
  releaseEl: HTMLElement | null = null;

  // magnetic
  magEl: HTMLElement | null = null;
  magRect: FocusRect | null = null;
  magStrength = 1;
  magX = 0;
  magY = 0;
  magRX = 0;
  magRY = 0;

  // smooth outputs
  rollSmooth = 0;
  vxSmooth = 0;
  vySmooth = 0;
  prevX = 0;
  prevY = 0;
  pulse = 0;

  cssCache: Record<string, string> = {};
  perf = { samples: 0, total: 0 };

  renderers = new Set<FrameRenderer>();
  listeners = new Set<FrameListener>();
  qualityListeners = new Set<QualityListener>();

  now(): number {
    return typeof performance !== "undefined" ? performance.now() : Date.now();
  }

  connect(stage: HTMLElement) {
    if (typeof window === "undefined") return;
    if (this.stage === stage && this.connected) return;
    this.disconnect();
    this.stage = stage;
    this.connected = true;
    const win = window;
    this.time = 0;
    this.lastTick = 0;
    this.lastPaint = 0;
    this.vw = win.innerWidth;
    this.vh = win.innerHeight;
    this.scrollY = win.scrollY || 0;
    this.prevScrollY = this.scrollY;
    const mqReduce = win.matchMedia("(prefers-reduced-motion: reduce)");
    const mqCoarse = win.matchMedia("(pointer: coarse)");
    this.reduce = mqReduce.matches;
    this.coarse = mqCoarse.matches;
    const nav = navigator as Navigator & { deviceMemory?: number };
    this.quality = pickQuality({
      cores: nav.hardwareConcurrency || 4,
      memory: nav.deviceMemory,
      coarse: this.coarse,
      reduce: this.reduce,
      dpr: win.devicePixelRatio || 1,
      width: win.innerWidth,
    });
    this.perf = { samples: 0, total: 0 };
    cameraFrame.quality = this.quality;
    cameraFrame.reduced = this.reduce;
    stage.dataset.camQuality = this.quality;
    this.qualityListeners.forEach((fn) => fn(this.quality));
    this.resetState();

    const ac = new AbortController();
    this.ac = ac;
    const signal = ac.signal;
    const passive: AddEventListenerOptions = { signal, passive: true };
    win.addEventListener("pointermove", this.onPointerMove, passive);
    win.addEventListener("pointerdown", this.onPointerDown, passive);
    win.addEventListener("pointerup", this.onPointerUp, passive);
    win.addEventListener("pointercancel", this.onPointerUp, passive);
    win.addEventListener("scroll", this.onScroll, passive);
    win.addEventListener("resize", this.onResize, passive);
    document.addEventListener("pointerleave", this.onPointerLeave, passive);
    document.addEventListener("visibilitychange", this.onVisibility);
    if (typeof mqReduce.addEventListener === "function") {
      mqReduce.addEventListener("change", this.onReduceChange);
    }
    if (typeof ResizeObserver !== "undefined") {
      this.ro = new ResizeObserver(() => {
        this.needMeasure = true;
        this.wake(500);
      });
      this.ro.observe(stage);
    }
    this.measure();
    this.wake(1400);
  }

  disconnect(expected?: HTMLElement) {
    if (expected && expected !== this.stage) return;
    this.ac?.abort();
    this.ac = null;
    this.ro?.disconnect();
    this.ro = null;
    this.stop();
    this.connected = false;
    if (this.stage) {
      this.stage.dataset.camIdle = "true";
      this.stage.dataset.camLocked = "false";
    }
    this.stage = null;
    this.releaseElement();
    this.resetState();
  }

  stop() {
    if (this.raf) window.cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.running = false;
    this.lastTick = 0;
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    if (paused) this.stop();
    else this.wake(500);
  }

  wake(ms = 900) {
    const now = this.now();
    this.activeUntil = Math.max(this.activeUntil, now + ms);
    this.schedule();
  }

  schedule() {
    if (!this.connected || this.paused || this.running) return;
    if (typeof window === "undefined" || document.hidden) return;
    this.running = true;
    this.lastTick = 0;
    this.raf = window.requestAnimationFrame(this.tick);
  }

  queueMeasure() {
    this.needMeasure = true;
    this.wake(400);
  }

  measure() {
    if (typeof window === "undefined") return;
    this.vw = window.innerWidth;
    this.vh = window.innerHeight;
    this.scrollY = window.scrollY || 0;
    this.maxScroll = Math.max(1, document.documentElement.scrollHeight - this.vh);
    const stage = this.stage;
    if (!stage) return;
    const els = Array.from(stage.querySelectorAll<HTMLElement>("[data-cam-section]"));
    const sy = this.scrollY;
    const sections: SectionEntry[] = [];
    for (const el of els) {
      const rect = el.getBoundingClientRect();
      const id = sceneFor(el.dataset.camSection).id;
      sections.push({
        el,
        id,
        scene: sceneFor(el.dataset.camSection),
        top: rect.top + sy,
        height: Math.max(1, rect.height),
      });
    }
    this.sections = sections;
    this.needMeasure = false;
    this.refreshFocusRect(true);
  }

  resetState() {
    this.aimX = 0;
    this.aimY = 0;
    this.aimVX = 0;
    this.aimVY = 0;
    this.swayX = 0;
    this.swayY = 0;
    this.swayRoll = 0;
    this.vxSmooth = 0;
    this.vySmooth = 0;
    this.rollSmooth = 0;
    this.prevX = 0;
    this.prevY = 0;
    this.scrollVel = 0;
    this.scrollSmooth = 0;
    this.transition = 0;
    this.pulse = 0;
    this.focusProgress = 0;
    this.focusVel = 0;
    this.focusStrength = 0;
    this.focusLocalX = 0;
    this.focusLocalY = 0;
    this.focusTiltX = 0;
    this.focusTiltY = 0;
    this.focusElScale = 1;
    this.mDolly = 0;
    this.cssCache = {};
    this.idle = true;
  }

  subscribe(fn: FrameListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** Register a WebGL/canvas renderer driven by the single camera tick. */
  addRenderer(fn: FrameRenderer): () => void {
    this.renderers.add(fn);
    this.wake(400);
    return () => this.renderers.delete(fn);
  }

  subscribeQuality(fn: QualityListener): () => void {
    this.qualityListeners.add(fn);
    return () => this.qualityListeners.delete(fn);
  }

  setQuality(next: CameraQuality) {
    if (this.quality === next) return;
    this.quality = next;
    cameraFrame.quality = next;
    if (this.stage) this.stage.dataset.camQuality = next;
    this.qualityListeners.forEach((fn) => fn(next));
  }

  onPointerMove = (event: PointerEvent) => {
    const now = this.now();
    if (event.pointerType === "touch") {
      this.touching = true;
      this.ptrX = event.clientX;
      this.ptrY = event.clientY;
      this.wake(700);
      return;
    }
    this.pointerSeen = true;
    const dtm = now - this.ptrLastT;
    if (this.ptrLastT > 0 && dtm > 0 && dtm < 220) {
      const vx = ((event.clientX - this.ptrLastX) / dtm) * 1000;
      const vy = ((event.clientY - this.ptrLastY) / dtm) * 1000;
      this.ptrVX = damp(this.ptrVX, clamp(vx, -2600, 2600), 12, dtm / 1000);
      this.ptrVY = damp(this.ptrVY, clamp(vy, -2600, 2600), 12, dtm / 1000);
    }
    this.ptrLastX = event.clientX;
    this.ptrLastY = event.clientY;
    this.ptrLastT = now;
    this.ptrX = event.clientX;
    this.ptrY = event.clientY;
    this.ptrNXTarget = clamp((event.clientX / this.vw) * 2 - 1, -1, 1);
    this.ptrNYTarget = clamp((event.clientY / this.vh) * 2 - 1, -1, 1);

    const targetEl = event.target instanceof Element ? event.target : null;
    const focusTarget = targetEl?.closest(FOCUS_SELECTOR) as HTMLElement | null;
    if (focusTarget !== this.focusEl) {
      if (focusTarget) this.setFocus(focusTarget);
      else this.clearFocus();
    }
    const magTarget = targetEl?.closest(MAGNETIC_SELECTOR) as HTMLElement | null;
    if (magTarget !== this.magEl) this.setMagnetic(magTarget);
    this.wake(1100);
  };

  onPointerDown = (event: PointerEvent) => {
    this.clickId += 1;
    this.clickX = event.clientX;
    this.clickY = event.clientY;
    this.pulse = 1;
    this.ptrX = event.clientX;
    this.ptrY = event.clientY;
    if (event.pointerType === "touch") {
      const tapped = event.target instanceof Element ? event.target.closest(FOCUS_SELECTOR) : null;
      if (tapped instanceof HTMLElement) {
        this.setFocus(tapped);
        window.setTimeout(() => {
          if (this.focusEl === tapped) this.clearFocus();
        }, 650);
      }
    }
    this.wake(950);
  };

  onPointerUp = (event: PointerEvent) => {
    if (event.pointerType === "touch") {
      this.touching = false;
      this.ptrNXTarget = 0;
      this.ptrNYTarget = 0;
    }
    this.wake(500);
  };

  onPointerLeave = () => {
    this.pointerSeen = false;
    this.ptrNXTarget = 0;
    this.ptrNYTarget = 0;
    this.ptrVX = 0;
    this.ptrVY = 0;
    this.clearFocus();
    this.setMagnetic(null);
    this.wake(800);
  };

  onScroll = () => {
    if (typeof window === "undefined") return;
    this.scrollY = window.scrollY || 0;
    this.refreshFocusRect(true);
    if (this.magEl) this.setMagnetic(null);
    this.wake(700);
  };

  onResize = () => {
    this.needMeasure = true;
    this.wake(600);
  };

  onVisibility = () => {
    if (document.hidden) this.stop();
    else this.wake(600);
  };

  onReduceChange = () => {
    if (typeof window === "undefined") return;
    this.reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    cameraFrame.reduced = this.reduce;
    this.wake(700);
  };

  setFocus(el: HTMLElement) {
    this.releaseElement();
    this.focusEl = el;
    this.releaseEl = null;
    const kind = el.dataset.camFocus || "panel";
    this.focusKind = kind;
    this.focusW = focusWeightFor(kind) * (this.coarse ? 0.35 : 1);
    const group = el.closest("[data-cam-group]") as HTMLElement | null;
    this.focusGroup = group || el.parentElement;
    this.focusLocalX = 0;
    this.focusLocalY = 0;
    this.focusRefreshAt = 0;
    el.setAttribute("data-cam-active", "true");
    this.refreshFocusRect(true);
    this.wake(700);
  }

  clearFocus() {
    if (!this.focusEl) return;
    this.focusEl.removeAttribute("data-cam-active");
    this.releaseEl = this.focusEl;
    this.focusEl = null;
    this.wake(900);
  }

  releaseElement() {
    const el = this.focusEl || this.releaseEl;
    if (!el) return;
    el.removeAttribute("data-cam-active");
    const st = el.style;
    st.removeProperty("--cam-rx");
    st.removeProperty("--cam-ry");
    st.removeProperty("--cam-el-s");
    st.removeProperty("--cam-mx");
    st.removeProperty("--cam-my");
    st.removeProperty("--cam-el-p");
    if (this.focusGroup) {
      this.focusGroup.removeAttribute("data-cam-locked");
      this.focusGroup.style.removeProperty("--cam-shift-x");
      this.focusGroup.style.removeProperty("--cam-shift-y");
      this.focusGroup.style.removeProperty("--cam-lock");
    }
    this.focusEl = null;
    this.releaseEl = null;
    this.focusGroup = null;
  }

  refreshFocusRect(force: boolean) {
    const el = this.focusEl;
    if (!el) return;
    const now = this.now();
    if (!force && now < this.focusRefreshAt) return;
    this.focusRefreshAt = now + 140;
    const rect = el.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4 || rect.bottom < -90 || rect.top > this.vh + 90) {
      this.clearFocus();
      return;
    }
    this.focusRect = { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
    const cxPx = rect.left + rect.width / 2;
    const cyPx = rect.top + rect.height / 2;
    this.focusCX = clamp((cxPx - this.vw / 2) / (this.vw / 2), -1, 1);
    this.focusCY = clamp((cyPx - this.vh / 2) / (this.vh / 2), -1, 1);
    this.focusSize = clamp((rect.width * rect.height) / (this.vw * this.vh), 0, 1);
  }

  setMagnetic(el: HTMLElement | null) {
    if (this.magEl && this.magEl !== el) {
      this.magEl.removeAttribute("data-cam-mag");
      this.magEl.style.removeProperty("--mag-x");
      this.magEl.style.removeProperty("--mag-y");
      this.magEl.style.removeProperty("--mag-rx");
      this.magEl.style.removeProperty("--mag-ry");
    }
    this.magEl = el;
    if (el) {
      const rect = el.getBoundingClientRect();
      this.magRect = { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
      this.magStrength = Number(el.dataset.camMagnetic) || 1;
      el.setAttribute("data-cam-mag", "true");
    } else {
      this.magRect = null;
    }
  }

  update(dt: number, now: number) {
    this.time += dt;
    const rd = this.reduce;
    const motion = rd ? 0 : 1;

    this.ptrSpeed = damp(this.ptrSpeed, clamp(Math.hypot(this.ptrVX, this.ptrVY) / 1100, 0, 1.4), 8, dt);
    this.ptrVX = damp(this.ptrVX, 0, 6, dt);
    this.ptrVY = damp(this.ptrVY, 0, 6, dt);
    this.ptrNX = damp(this.ptrNX, this.ptrNXTarget, 9, dt);
    this.ptrNY = damp(this.ptrNY, this.ptrNYTarget, 9, dt);

    const sv = dt > 0 ? (this.scrollY - this.prevScrollY) / dt : 0;
    this.prevScrollY = this.scrollY;
    this.scrollVel = damp(this.scrollVel, clamp(sv, -3600, 3600), 9, dt);
    if (Math.abs(this.scrollVel) < 5) this.scrollVel = 0;
    this.scrollSmooth = clamp(this.scrollVel / 1700, -1, 1);

    const located = locateSection(this.sections, this.scrollY, this.vh);
    if (located.index !== this.sectionIndex) {
      this.transitionDir = located.index > this.sectionIndex ? 1 : -1;
      this.transition = 1;
      this.sectionIndex = located.index;
      this.activeUntil = Math.max(this.activeUntil, now + 950);
    }
    this.sectionProgress = damp(this.sectionProgress, located.progress, 5, dt);
    const scene = this.sections[this.sectionIndex]?.scene ?? DEFAULT_SCENE;

    // continuous scene blend: the camera never resets between sections
    this.mZoom = damp(this.mZoom, scene.zoom, 1.1, dt);
    this.mRoll = damp(this.mRoll, scene.roll, 1.3, dt);
    this.mYaw = damp(this.mYaw, scene.yaw, 1.3, dt);
    this.mPitch = damp(this.mPitch, scene.pitch, 1.3, dt);
    this.mPush = damp(this.mPush, scene.push, 1.1, dt);
    this.mDof = damp(this.mDof, scene.dof, 1.3, dt);
    this.mExposure = damp(this.mExposure, scene.exposure, 1.3, dt);
    this.mDistance = damp(this.mDistance, scene.distance, 1.2, dt);
    this.mLens = damp(this.mLens, scene.lensStrength, 1.0, dt);

    // handheld sway from layered organic noise
    const T = this.time;
    const swayXT = organic(T, 1.7) * this.mYaw * 0.52 * motion + Math.sin(T * 0.41) * 0.035 * motion;
    const swayYT = organic(T, 4.3) * this.mPitch * 0.44 * motion + Math.sin(T * 0.33 + 2.1) * 0.03 * motion;
    const swayRollT =
      (organic(T, 7.9) * 0.82 + Math.sin(T * 0.5 + 0.7) * 0.18) * this.mRoll * 0.64 * motion;
    this.swayX = damp(this.swayX, swayXT, 2.2, dt);
    this.swayY = damp(this.swayY, swayYT, 2.2, dt);
    this.swayRoll = damp(this.swayRoll, swayRollT + this.scrollSmooth * 0.82 * motion, 3.1, dt);

    // focus spring and follow
    if (this.focusEl && now >= this.focusRefreshAt) this.refreshFocusRect(false);
    const wantFocus = this.focusEl ? 1 : 0;
    const nextFocus = springStep(
      this.focusProgress,
      this.focusVel,
      wantFocus,
      wantFocus ? 15 : 20,
      wantFocus ? 7.2 : 11.5,
      dt,
    );
    this.focusProgress = clamp(nextFocus[0], 0, 1.08);
    this.focusVel = nextFocus[1];
    const fps = clamp(this.focusProgress, 0, 1);
    const fw = this.focusW;
    const focusAbs = fw * fps;
    this.focusStrength = damp(this.focusStrength, focusAbs, 6, dt);
    this.focusBreathe = Math.sin(T * 1.65) * 0.6 + Math.sin(T * 0.77 + 1.2) * 0.4;

    // camera aim: pointer + subject pull, spring with inertia
    const aimGain = (this.coarse ? 0 : 0.58) * (this.pointerSeen ? 1 : 0);
    const pointerRetreat = 1 - 0.42 * focusAbs;
    let aimTX = this.ptrNXTarget * aimGain * pointerRetreat + this.focusCX * 0.5 * focusAbs;
    let aimTY = this.ptrNYTarget * (this.coarse ? 0 : 0.44) * pointerRetreat + this.focusCY * 0.38 * focusAbs;
    if (rd) {
      aimTX = 0;
      aimTY = 0;
    }
    aimTX = clamp(aimTX, -1.15, 1.15);
    aimTY = clamp(aimTY, -1.0, 1.0);
    const aimStep = springStep(this.aimX, this.aimVX, aimTX, 15, 6.8, dt);
    this.aimX = aimStep[0];
    this.aimVX = aimStep[1];
    const aimStepY = springStep(this.aimY, this.aimVY, aimTY, 15, 6.8, dt);
    this.aimY = aimStepY[0];
    this.aimVY = aimStepY[1];

    // cinematic dolly: smaller subjects push in deeper, with gentle focus breathing
    const sizeNorm = clamp(this.focusSize * 7, 0, 1);
    const dollyT = rd
      ? 0
      : (0.046 + 0.062 * (1 - sizeNorm)) * focusAbs + this.focusBreathe * 0.0035 * focusAbs;
    this.mDolly = damp(this.mDolly, dollyT, 10, dt);

    this.transition = damp(this.transition, 0, 2.1, dt);
    if (this.transition < 0.002) this.transition = 0;
    this.pulse = damp(this.pulse, 0, 4.5, dt);
    if (this.pulse < 0.002) this.pulse = 0;

    const rollT =
      this.swayRoll +
      this.transition * 1.25 * this.transitionDir * motion -
      clamp(this.aimVX * 0.035, -0.5, 0.5) * motion;
    this.rollSmooth = damp(this.rollSmooth, rollT, 4.2, dt);

    this.updateMagnetic(dt);
    this.updateElementVars(dt);
    this.updateGroupVars();

    const f = cameraFrame;
    const x = this.aimX + this.swayX;
    const y = this.aimY + this.swayY;
    if (dt > 0) {
      this.vxSmooth = damp(this.vxSmooth, (x - this.prevX) / dt, 10, dt);
      this.vySmooth = damp(this.vySmooth, (y - this.prevY) / dt, 10, dt);
    }
    this.prevX = x;
    this.prevY = y;
    const speed = clamp(this.ptrSpeed + Math.abs(this.scrollSmooth) * 0.8, 0, 1.5);
    const zoom = rd ? 0 : this.mZoom * 0.5 + this.mDolly + this.transition * 0.008;

    f.x = x;
    f.y = y;
    f.vx = this.vxSmooth;
    f.vy = this.vySmooth;
    f.yaw = this.swayX * 0.5 + clamp(this.aimVX * 0.02, -0.1, 0.1);
    f.pitch = this.swayY * 0.5;
    f.roll = this.rollSmooth;
    f.zoom = zoom;
    f.dolly = this.mDolly;
    f.push = this.mPush * 0.55 + this.scrollSmooth * 0.2 + this.transition * 0.25 * this.transitionDir;
    f.fov = clamp(46 - zoom * 260 - this.mLens * 2, 26, 62);
    f.focusDistance =
      this.focusEl && this.focusRect
        ? focusDistanceFor(this.focusRect, this.vw, this.vh, { distance: this.mDistance })
        : this.mDistance;
    f.focusProgress = this.focusProgress;
    f.focusStrength = this.focusStrength;
    f.locked = !!this.focusEl && fps > 0.03;
    f.dof = this.mDof;
    f.ca =
      0.52 +
      this.ptrSpeed * 0.45 +
      Math.abs(this.vxSmooth) * 0.08 +
      focusAbs * 0.35 +
      this.transition * 0.45 +
      Math.abs(this.scrollSmooth) * 0.25;
    f.distortion = this.mLens;
    f.lensStrength = rd
      ? this.mLens * 0.85
      : this.mLens *
        (1 +
          0.3 * focusAbs +
          0.38 * this.transition +
          0.2 * speed +
          0.12 * Math.abs(this.scrollSmooth) +
          0.16 * this.mDolly * 8);
    f.exposure = this.mExposure - focusAbs * 0.02 + Math.sin(T * 0.21) * 0.008 * motion;
    f.pulse = this.pulse;
    f.motion = clamp(speed + focusAbs * 0.3 + this.transition * 0.5, 0, 1.5);
    f.scroll = this.scrollY;
    f.sectionProgress = this.sectionProgress;
    f.sectionId = scene.id;
    f.sectionIndex = this.sectionIndex;
    f.lens = scene.lens;
    f.aperture = normalizeAperture(scene.aperture, "f/2.8");
    f.sceneLabel = scene.label;
    f.grid = 0;
    f.hud = 0;
    f.time = T;
    f.quality = this.quality;
    f.pointerX = this.ptrNX;
    f.pointerY = this.ptrNY;
    f.focusKind = this.focusEl ? this.focusKind : "";
    f.breathe = this.focusBreathe;
    f.transition = this.transition;
    f.focusX = clamp(0.5 + this.focusCX * 0.5, 0, 1);
    f.focusY = clamp(0.5 + this.focusCY * 0.5, 0, 1);
    f.focusSize = this.focusSize;
    f.speed = speed;
    f.reduced = rd;
    if (this.focusEl && this.focusRect) {
      const view = f.focus ?? {
        rect: { left: 0, top: 0, width: 0, height: 0 },
        bracket: { x: 0, y: 0, w: 0, h: 0 },
        kind: "",
        label: "",
        aperture: "",
        ratio: 0,
      };
      const r = this.focusRect;
      view.rect.left = r.left;
      view.rect.top = r.top;
      view.rect.width = r.width;
      view.rect.height = r.height;
      const b = bracketFor(r, this.vw, this.vh);
      view.bracket.x = b.x;
      view.bracket.y = b.y;
      view.bracket.w = b.w;
      view.bracket.h = b.h;
      view.kind = this.focusKind;
      view.ratio = this.focusSize;
      f.focus = view;
    } else {
      f.focus = null;
    }

    const settled =
      now >= this.activeUntil &&
      Math.abs(this.focusProgress) < 0.012 &&
      Math.abs(this.focusVel) < 0.02 &&
      Math.abs(this.aimVX) + Math.abs(this.aimVY) < 0.02 &&
      Math.abs(this.aimX - aimTX) < 0.002 &&
      Math.abs(this.aimY - aimTY) < 0.002 &&
      this.transition < 0.005 &&
      Math.abs(this.scrollSmooth) < 0.01 &&
      this.pulse < 0.005 &&
      Math.abs(this.ptrSpeed) < 0.01;
    this.idle = settled;
    f.active = !settled;
    f.idle = settled;
  }

  updateMagnetic(dt: number) {
    const el = this.magEl;
    if (!el || !this.magRect || this.coarse || this.reduce) {
      if (el && !this.magRect) {
        this.magX = damp(this.magX, 0, 10, dt);
        this.magY = damp(this.magY, 0, 10, dt);
      }
      return;
    }
    const off = magneticOffset(this.ptrX, this.ptrY, this.magRect, this.magStrength);
    this.magX = damp(this.magX, off.x, 12, dt);
    this.magY = damp(this.magY, off.y, 12, dt);
    this.magRX = damp(this.magRX, off.rx, 12, dt);
    this.magRY = damp(this.magRY, off.ry, 12, dt);
    const st = el.style;
    st.setProperty("--mag-x", `${this.magX.toFixed(2)}px`);
    st.setProperty("--mag-y", `${this.magY.toFixed(2)}px`);
    st.setProperty("--mag-rx", `${this.magRX.toFixed(2)}deg`);
    st.setProperty("--mag-ry", `${this.magRY.toFixed(2)}deg`);
  }

  updateElementVars(dt: number) {
    const el = this.focusEl || this.releaseEl;
    if (!el) return;
    const active = !!this.focusEl;
    const p = clamp(this.focusProgress, 0, 1.05);
    let lx = 0;
    let ly = 0;
    if (active && this.focusRect && !this.coarse) {
      lx = clamp(
        (this.ptrX - (this.focusRect.left + this.focusRect.width / 2)) / (this.focusRect.width / 2),
        -1.1,
        1.1,
      );
      ly = clamp(
        (this.ptrY - (this.focusRect.top + this.focusRect.height / 2)) / (this.focusRect.height / 2),
        -0.8,
        0.8,
      );
    }
    this.focusLocalX = damp(this.focusLocalX, active ? lx : 0, 9, dt);
    this.focusLocalY = damp(this.focusLocalY, active ? ly : 0, 9, dt);
    const w = this.focusW;
    const rxT = -this.focusLocalY * 5.2 * w * p;
    const ryT = this.focusLocalX * 6.4 * w * p;
    const sT = 1 + 0.062 * w * p + this.focusBreathe * 0.007 * p;
    this.focusTiltX = damp(this.focusTiltX, rxT, 10, dt);
    this.focusTiltY = damp(this.focusTiltY, ryT, 10, dt);
    this.focusElScale = damp(this.focusElScale, sT, 12, dt);
    const mx = 50 + this.focusLocalX * 38;
    const my = 42 + this.focusLocalY * 38;
    const st = el.style;
    st.setProperty("--cam-rx", `${this.focusTiltX.toFixed(2)}deg`);
    st.setProperty("--cam-ry", `${this.focusTiltY.toFixed(2)}deg`);
    st.setProperty("--cam-el-s", this.focusElScale.toFixed(4));
    st.setProperty("--cam-mx", `${mx.toFixed(1)}%`);
    st.setProperty("--cam-my", `${my.toFixed(1)}%`);
    st.setProperty("--cam-el-p", p.toFixed(3));
    if (!active) {
      const settled =
        p < 0.015 &&
        Math.abs(this.focusTiltX) < 0.02 &&
        Math.abs(this.focusTiltY) < 0.02 &&
        Math.abs(this.focusElScale - 1) < 0.002;
      if (settled) {
        st.removeProperty("--cam-rx");
        st.removeProperty("--cam-ry");
        st.removeProperty("--cam-el-s");
        st.removeProperty("--cam-mx");
        st.removeProperty("--cam-my");
        st.removeProperty("--cam-el-p");
        if (this.releaseEl === el) this.releaseEl = null;
      }
    }
  }

  updateGroupVars() {
    const g = this.focusGroup;
    if (!g) return;
    const p = clamp(this.focusProgress, 0, 1.05);
    if (p > 0.02 || this.focusEl) {
      const w = this.focusW;
      const sx = -clamp(this.focusCX * this.vw * 0.5 * 0.095 * w * p, -28, 28);
      const sy = -clamp(this.focusCY * this.vh * 0.5 * 0.075 * w * p, -20, 20);
      g.style.setProperty("--cam-shift-x", `${sx.toFixed(2)}px`);
      g.style.setProperty("--cam-shift-y", `${sy.toFixed(2)}px`);
      g.style.setProperty("--cam-lock", p.toFixed(3));
    } else {
      g.removeAttribute("data-cam-locked");
      g.style.removeProperty("--cam-shift-x");
      g.style.removeProperty("--cam-shift-y");
      g.style.removeProperty("--cam-lock");
      this.focusGroup = null;
    }
  }

  writeCss(f: CameraFrame) {
    const stage = this.stage;
    if (!stage) return;
    const set = (name: string, value: string) => {
      if (this.cssCache[name] !== value) {
        this.cssCache[name] = value;
        stage.style.setProperty(name, value);
      }
    };
    set("--cam-x", f.x.toFixed(3));
    set("--cam-y", f.y.toFixed(3));
    set("--cam-vx", f.vx.toFixed(3));
    set("--cam-vy", f.vy.toFixed(3));
    set("--cam-roll", `${f.roll.toFixed(3)}deg`);
    set("--cam-z", f.zoom.toFixed(4));
    set("--cam-focus", f.focusStrength.toFixed(3));
    set("--cam-lock", clamp(f.focusProgress, 0, 1).toFixed(3));
    set("--cam-lens", f.lensStrength.toFixed(3));
    set("--cam-motion", f.motion.toFixed(3));
    set("--cam-pulse", f.pulse.toFixed(3));
    set("--cam-px", f.pointerX.toFixed(3));
    set("--cam-py", f.pointerY.toFixed(3));
    set("--cam-fx", f.focusX.toFixed(3));
    set("--cam-fy", f.focusY.toFixed(3));
    set("--cam-transition", f.transition.toFixed(3));
    const lock = f.locked ? "true" : "false";
    if (stage.dataset.camLocked !== lock) stage.dataset.camLocked = lock;
    const idle = this.idle ? "true" : "false";
    if (stage.dataset.camIdle !== idle) stage.dataset.camIdle = idle;
  }

  paint(now: number, dt: number) {
    this.writeCss(cameraFrame);
    this.renderers.forEach((fn) => fn(cameraFrame, now, dt));
    this.listeners.forEach((fn) => fn(cameraFrame));
  }

  tick = (now: number) => {
    if (!this.running) return;
    this.raf = window.requestAnimationFrame(this.tick);
    const safeNow = typeof now === "number" ? now : this.now();
    if (!this.lastTick) this.lastTick = safeNow;
    let dtMs = safeNow - this.lastTick;
    this.lastTick = safeNow;
    if (dtMs <= 0) return;
    if (dtMs > 100) dtMs = 100;
    const dt = dtMs / 1000;

    if (this.needMeasure) this.measure();
    this.update(dt, safeNow);

    if (!this.idle && dtMs > 7 && dtMs < 60 && !this.reduce) {
      this.perf.samples += 1;
      this.perf.total += dtMs;
      if (this.perf.samples >= 80) {
        const avg = this.perf.total / this.perf.samples;
        this.perf.samples = 0;
        this.perf.total = 0;
        const next = degradeQuality(this.quality, avg);
        if (next !== this.quality) this.setQuality(next);
      }
    }

    const shouldPaint = !this.idle || safeNow - this.lastPaint >= IDLE_PAINT_MS;
    if (shouldPaint) {
      this.lastPaint = safeNow;
      this.paint(safeNow, dt);
    }

    if (
      this.idle &&
      safeNow >= this.activeUntil &&
      !this.focusEl &&
      this.focusProgress < 0.01 &&
      this.transition < 0.005
    ) {
      this.paint(safeNow, dt);
      this.stop();
    }
  };
}

export const cameraEngine = new CameraEngine();
