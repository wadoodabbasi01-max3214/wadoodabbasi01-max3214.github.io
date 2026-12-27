"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { motion } from "framer-motion";
import { useReducedMotion } from "@/lib/useReducedMotion";
import type { Variants } from "framer-motion";
import { ArrowUpRight, Play } from "lucide-react";
import { cameraEngine, cameraFrame, clamp, damp } from "@/lib/camera";
import type { Settings, WorkItem } from "@/lib/types";
import { createWaveField } from "@/lib/waveField";
import InkButton from "./InkButton";
import ink from "./ink.module.css";
import styles from "./lensHero.module.css";

type Props = {
  settings: Settings;
  strip: WorkItem[];
  counts: { work: number; proof: number; reveals: number };
  onOpen: (item: WorkItem) => void;
  paused?: boolean;
};

const wordVar: Variants = {
  hidden: { y: "118%", opacity: 0, rotateX: -52, transformPerspective: 760 },
  show: {
    y: "0%",
    opacity: 1,
    rotateX: 0,
    transformPerspective: 760,
    transition: { duration: 0.82, ease: [0.16, 1, 0.3, 1] },
  },
};

const headlineWrap: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.085, delayChildren: 0.24 } },
};

const SCENE_VERT = `#version 300 es
layout(location = 0) in vec2 aPos;
uniform mat4 uViewProj;
uniform mat4 uModel;
uniform vec2 uSize;
uniform float uFlip;
out vec2 vUv;
void main() {
  vec3 p = (uModel * vec4(aPos.x * uSize.x, aPos.y * uSize.y, 0.0, 2.0)).xyz;
  gl_Position = uViewProj * vec4(p, 1.0);
  vec2 uv = vec2(aPos.x + 0.5, aPos.y + 0.5);
  vUv = vec2(mix(uv.x, 1.0 - uv.x, uFlip), uv.y);
}`;

const SCENE_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform float uOpacity;
uniform float uTime;
uniform float uTint;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec3 c = texture(uTex, vUv).rgb;
  vec2 e = min(vUv, 1.0 - vUv);
  float edge = smoothstep(0.05, 0.0, min(e.x, e.y));
  vec3 foil = 0.5 + 0.5 * cos(6.28318 * (vUv.x * 0.8 + vUv.y * 0.45 + uTime * 0.06 + uTint + vec3(0.0, 0.33, 0.67)));
  c = c * 1.08 - 0.02;
  float sweep = 0.5 + 0.5 * sin(vUv.x * 2.6 - uTime * 1.6 + uTint * 9.0);
  c += c * sweep * 0.16;
  c = mix(c, foil, edge * 0.72);
  c *= uOpacity;
  outColor = vec4(max(c, 0.0), 1.0);
}`;

const QUAD_VERT = `#version 300 es
layout(location = 0) in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const POST_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uWave;
uniform vec2 uRes;
uniform vec2 uLens;
uniform float uLensStrength;
uniform float uTime;
uniform vec2 uVel;
uniform float uScroll;
uniform float uWaveOn;
uniform vec2 uWaveTexel;
uniform vec2 uWaveDecode;
uniform vec4 uCam;
uniform vec4 uCamFx;
uniform float uKick;
in vec2 vUv;
out vec4 outColor;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
vec3 spectrum(float t) {
  return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
}
float waveH(vec2 uv) {
  return texture(uWave, clamp(uv, 0.0, 1.0)).r * uWaveDecode.x - uWaveDecode.y;
}
float inside(vec2 uv) {
  return step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
}

void main() {
  float aspect = uRes.x / uRes.y;
  vec2 inv = vec2(1.0 / aspect, 1.0);
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  vec2 c = (uLens - 0.5) * vec2(aspect, 1.0);

  // camera roll and zoom
  float cr = cos(uCam.z);
  float sr = sin(uCam.z);
  mat2 camM = mat2(cr, -sr, sr, cr);
  p = camM * p;
  c = camM * c;
  float zs = 1.0 / (1.0 + uCam.w * 0.055);
  p *= zs;
  c *= zs;

  // camera pan: the whole view drifts with the physical body
  vec2 pan = uCam.xy * vec2(0.026, 0.02);
  p += pan;
  c += pan;

  // wide-angle barrel curvature, stronger and dynamic with lens, scroll, moves
  float r2 = dot(p, p);
  float lens = uLensStrength;
  float curve = 0.33 + 0.17 * lens + uScroll * 0.11 + uKick * 0.1 + uCamFx.w * 0.03;
  vec2 bp = p * (1.0 + curve * r2 + (0.12 + 0.08 * lens) * r2 * r2);

  // glass lens dome + swirl around the point of attention
  vec2 d = bp - c;
  float r = length(d);
  float w = 0.6;
  float g = exp(-(r * r) / (w * w));
  float camLens = lens + uCamFx.z * 0.18;
  float bulge = camLens * g * 0.95;
  float swirl = 0.9 * camLens * exp(-(r * r) / (w * w * 1.85)) * (1.0 - 0.22 * g);
  float cs = cos(swirl);
  float sn = sin(swirl);
  vec2 dr = vec2(d.x * cs - d.y * sn, d.x * sn + d.y * cs);
  vec2 pd = c + dr * (1.0 - 0.88 * bulge);

  // liquid surface bend (only while ripples or a push-in are active)
  vec2 wuv = pd * inv + 0.5;
  vec2 bend = vec2(0.0);
  float crest = 0.0;
  float ridge = 0.0;
  float waveEdge = 0.0;
  if (uWaveOn > 0.5) {
    vec2 tx = vec2(uWaveTexel.x, 0.0);
    vec2 ty = vec2(0.0, uWaveTexel.y);
    float gx = (waveH(wuv + tx) - waveH(wuv - tx)) / (2.0 * uWaveTexel.x * aspect);
    float gy = (waveH(wuv + ty) - waveH(wuv - ty)) / (2.0 * uWaveTexel.y);
    vec2 slope = vec2(gx, gy);
    bend = -slope * 0.1;
    float bl = length(bend);
    if (bl > 0.085) bend *= 0.085 / bl;
    float height = waveH(wuv);
    crest = smoothstep(0.045, 0.42, abs(height));
    ridge = smoothstep(0.25, 1.8, length(slope));
    waveEdge = smoothstep(0.0, 0.085, bl);
  }
  vec2 ray = pd + bend - p;

  // lens dispersion: three wavelengths refracted by slightly different amounts
  float spread = 0.012 + 0.011 * r2 + (uCamFx.x - 0.5) * 0.015 + uKick * 0.03 + length(uVel) * 0.015 + waveEdge * 0.034 + uCamFx.z * 0.012;
  vec2 uvR = (p + ray * (1.0 + spread)) * inv + 0.5;
  vec2 uvG = (p + ray) * inv + 0.5;
  vec2 uvB = (p + ray * (1.0 - spread)) * inv + 0.5;
  vec3 col;
  col.r = texture(uScene, clamp(uvR, 0.0, 1.0)).r * inside(uvR);
  col.g = texture(uScene, clamp(uvG, 0.0, 1.0)).g * inside(uvG);
  col.b = texture(uScene, clamp(uvB, 0.0, 1.0)).b * inside(uvB);

  if (uWaveOn > 0.5) {
    vec3 iri = spectrum(atan(bend.y, bend.x) / 6.28318 + r * 1.7 + uTime * 0.12 + 0.08);
    col += iri * (crest * 0.08 + ridge * 0.2) * (0.5 + 0.5 * camLens);
  }

  float ang = atan(d.y, d.x);
  vec3 foil = spectrum(ang / 6.28318 * 1.35 + r * 2.3 + uTime * 0.15);
  col += foil * exp(-(r * r) / (w * w * 0.85)) * camLens * 0.055;

  // streak along fast camera motion
  col += vec3(0.55, 0.82, 1.0) * exp(-abs(d.y) * 62.0) * exp(-abs(d.x) * 2.8) * (length(uVel) * 0.9 + uCamFx.w * 0.45) * camLens;

  // lens vignette, exposure breathing, light grain
  float vig = smoothstep(1.3, 0.28, length(p));
  col *= mix(0.34 - uCamFx.w * 0.08, 1.0, vig);
  col *= 1.0 + (uCamFx.y - 0.02) * 1.3;
  col += (hash(gl_FragCoord.xy + fract(uTime) * 113.0) - 0.5) * 0.028;

  outColor = vec4(max(col, 0.0), 1.0);
}`;

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.error("[lens shader]", gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

function link(gl: WebGL2RenderingContext, vertSrc: string, fragSrc: string) {
  const vs = compile(gl, gl.VERTEX_SHADER, vertSrc);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragSrc);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error("[lens link]", gl.getProgramInfoLog(prog));
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

function setPerspective(out: Float32Array, fovY: number, aspect: number, near: number, far: number) {
  const f = 1 / Math.tan(fovY / 2);
  const nf = 1 / (near - far);
  out[0] = f / aspect;
  out[1] = 0;
  out[2] = 0;
  out[3] = 0;
  out[4] = 0;
  out[5] = f;
  out[6] = 0;
  out[7] = 0;
  out[8] = 0;
  out[9] = 0;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[12] = 0;
  out[13] = 0;
  out[14] = 2 * far * near * nf;
  out[15] = 0;
}

function setLookAt(
  out: Float32Array,
  ex: number,
  ey: number,
  ez: number,
  cx: number,
  cy: number,
  cz: number,
  ux: number,
  uy: number,
  uz: number,
) {
  let zx = ex - cx;
  let zy = ey - cy;
  let zz = ez - cz;
  const zl = Math.hypot(zx, zy, zz) || 1;
  zx /= zl;
  zy /= zl;
  zz /= zl;
  let xx = uy * zz - uz * zy;
  let xy = uz * zx - ux * zz;
  let xz = ux * zy - uy * zx;
  const xl = Math.hypot(xx, xy, xz) || 1;
  xx /= xl;
  xy /= xl;
  xz /= xl;
  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;
  out[0] = xx;
  out[1] = yx;
  out[2] = zx;
  out[3] = 0;
  out[4] = xy;
  out[5] = yy;
  out[6] = zy;
  out[7] = 0;
  out[8] = xz;
  out[9] = yz;
  out[10] = zz;
  out[11] = 0;
  out[12] = -(xx * ex + xy * ey + xz * ez);
  out[13] = -(yx * ex + yy * ey + yz * ez);
  out[14] = -(zx * ex + zy * ey + zz * ez);
  out[15] = 1;
}

function mulMat(out: Float32Array, a: Float32Array, b: Float32Array) {
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      out[c * 4 + r] =
        a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
  }
}

function CountUp({ value, play, reduce }: { value: string; play: boolean; reduce: boolean }) {
  const match = value.match(/^([\d.]+)(.*)$/);
  const target = match ? parseFloat(match[1]) : 0;
  const suffix = match ? match[2] : "";
  const decimals = match && match[1].includes(".") ? 1 : 0;
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (reduce) {
      setShown(target);
      return;
    }
    if (!play) {
      setShown(0);
      return;
    }
    let raf = 0;
    let start = 0;
    const tick = (now: number) => {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / 1400);
      setShown(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    const timer = window.setTimeout(() => {
      raf = requestAnimationFrame(tick);
    }, 520);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [play, reduce, target]);

  return (
    <>
      {shown.toFixed(decimals)}
      {suffix}
    </>
  );
}

const TILE_CAP = 14;
const ROWS = [-2.7, 0, 2.7];
const COLS = 12;

export default function LensHero({ settings, strip, paused = false }: Props) {
  const reduce = useReducedMotion();
  const heroRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);
  const [broken, setBroken] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [booted, setBooted] = useState(!paused);
  const play = !paused;

  const name = settings.siteName || "Thumbforge";
  const showLogo = Boolean(settings.logo) && !broken;
  const chars = useMemo(() => Array.from(name), [name]);
  const headWords = useMemo(
    () => (settings.headline || "Thumbnails that").trim().split(/\s+/),
    [settings.headline],
  );
  const accentWords = useMemo(
    () => (settings.headlineAccent || "win the click.").trim().split(/\s+/),
    [settings.headlineAccent],
  );
  const headlineFull = `${headWords.join(" ")} ${accentWords.join(" ")}`;
  const frameUrls = useMemo(
    () => strip.map((item) => item.image).filter((src): src is string => Boolean(src)).slice(0, 20),
    [strip],
  );

  useEffect(() => {
    pausedRef.current = paused;
    if (paused) return;
    const id = window.setTimeout(() => setBooted(true), 320);
    return () => window.clearTimeout(id);
  }, [paused]);

  /* WebGL lens chamber: thumbnails on a rotating barrel, camera-driven fisheye and spectral lens. */
  useEffect(() => {
    if (!booted) return;
    const canvas = canvasRef.current;
    const hero = heroRef.current;
    if (!canvas || !hero) return;
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: true,
      stencil: false,
      powerPreference: "high-performance",
    });
    if (!gl) {
      console.error("[lens] webgl2 unavailable");
      setFallback(true);
      return;
    }
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    const gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : "";
    if (/swiftshader|llvmpipe|software/i.test(gpu)) {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      setFallback(true);
      return;
    }
    const sceneProg = link(gl, SCENE_VERT, SCENE_FRAG);
    const postProg = link(gl, QUAD_VERT, POST_FRAG);
    if (!sceneProg || !postProg) {
      console.error("[lens] program failed", !!sceneProg, !!postProg);
      setFallback(true);
      return;
    }

    const fsBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, fsBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]),
      gl.STATIC_DRAW,
    );

    const uScene = {
      viewProj: gl.getUniformLocation(sceneProg, "uViewProj"),
      model: gl.getUniformLocation(sceneProg, "uModel"),
      size: gl.getUniformLocation(sceneProg, "uSize"),
      flip: gl.getUniformLocation(sceneProg, "uFlip"),
      tex: gl.getUniformLocation(sceneProg, "uTex"),
      opacity: gl.getUniformLocation(sceneProg, "uOpacity"),
      time: gl.getUniformLocation(sceneProg, "uTime"),
      tint: gl.getUniformLocation(sceneProg, "uTint"),
    };
    const uPost = {
      scene: gl.getUniformLocation(postProg, "uScene"),
      wave: gl.getUniformLocation(postProg, "uWave"),
      res: gl.getUniformLocation(postProg, "uRes"),
      lens: gl.getUniformLocation(postProg, "uLens"),
      strength: gl.getUniformLocation(postProg, "uLensStrength"),
      time: gl.getUniformLocation(postProg, "uTime"),
      vel: gl.getUniformLocation(postProg, "uVel"),
      scroll: gl.getUniformLocation(postProg, "uScroll"),
      waveOn: gl.getUniformLocation(postProg, "uWaveOn"),
      waveTexel: gl.getUniformLocation(postProg, "uWaveTexel"),
      waveDecode: gl.getUniformLocation(postProg, "uWaveDecode"),
      cam: gl.getUniformLocation(postProg, "uCam"),
      camFx: gl.getUniformLocation(postProg, "uCamFx"),
      kick: gl.getUniformLocation(postProg, "uKick"),
    };
    const waveField = createWaveField(gl, { maxSize: 144, damping: 0.991, speed: 0.34 });

    const textures: WebGLTexture[] = [];
    let disposed = false;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

    const pushTexture = (source: HTMLCanvasElement) => {
      if (disposed || textures.length >= TILE_CAP) return;
      const tex = gl.createTexture();
      if (!tex) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      } catch {
        gl.deleteTexture(tex);
        return;
      }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      textures.push(tex);
      cameraEngine.wake(500);
    };

    frameUrls.forEach((url, i) => {
      if (i >= TILE_CAP) return;
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (disposed || textures.length >= TILE_CAP) return;
        try {
          const c = document.createElement("canvas");
          c.width = 512;
          c.height = 288;
          const ctx = c.getContext("2d");
          if (!ctx) return;
          const iw = img.naturalWidth || 16;
          const ih = img.naturalHeight || 9;
          const scale = Math.max(c.width / iw, c.height / ih);
          const dw = iw * scale;
          const dh = ih * scale;
          ctx.drawImage(img, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
          pushTexture(c);
        } catch {
          /* skip unreadable frame */
        }
      };
      img.src = url;
    });

    const fallbackTimer = window.setTimeout(() => {
      if (!disposed && textures.length === 0) setFallback(true);
    }, 3200);

    let w = 1;
    let h = 1;
    let sceneW = 1;
    let sceneH = 1;
    let fbo: WebGLFramebuffer | null = null;
    let sceneTex: WebGLTexture | null = null;
    let depthRb: WebGLRenderbuffer | null = null;

    const destroyTargets = () => {
      if (fbo) gl.deleteFramebuffer(fbo);
      if (sceneTex) gl.deleteTexture(sceneTex);
      if (depthRb) gl.deleteRenderbuffer(depthRb);
      fbo = null;
      sceneTex = null;
      depthRb = null;
    };

    const buildTargets = () => {
      destroyTargets();
      sceneTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, sceneTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, sceneW, sceneH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTex, 0);
      depthRb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, depthRb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, sceneW, sceneH);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depthRb);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };

    let R = 7.2;
    let tileW = 3.52;
    let tileH = 1.98;
    let rowY = ROWS;
    const tiles: { theta: number; y: number; flip: boolean; seed: number }[] = [];
    for (let r = 0; r < ROWS.length; r++) {
      for (let c = 0; c < COLS; c++) {
        const seed = r * COLS + c;
        tiles.push({ theta: (c / COLS) * Math.PI * 2, y: ROWS[r], flip: (seed * 5 + c) % 2 === 0, seed });
      }
    }

    const rectInfo = { left: 0, topAbs: 0, width: 1, height: 1 };
    const measureRect = () => {
      const rect = hero.getBoundingClientRect();
      rectInfo.left = rect.left;
      rectInfo.topAbs = rect.top + (window.scrollY || 0);
      rectInfo.width = Math.max(1, rect.width);
      rectInfo.height = Math.max(1, rect.height);
    };

    let quality = cameraFrame.quality;
    let coarse = window.matchMedia("(pointer: coarse)").matches;

    const resize = () => {
      measureRect();
      const phone = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 720;
      coarse = phone;
      const dprCap = phone ? 0.7 : quality === "high" ? 1.15 : quality === "balanced" ? 1 : 0.85;
      const sceneBase = quality === "high" ? 0.64 : quality === "balanced" ? 0.54 : 0.42;
      const sceneScale = phone ? Math.min(sceneBase, 0.4) : sceneBase;
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      w = Math.max(2, Math.floor(rectInfo.width * dpr));
      h = Math.max(2, Math.floor(rectInfo.height * dpr));
      canvas.width = w;
      canvas.height = h;
      sceneW = Math.max(2, Math.floor(w * sceneScale));
      sceneH = Math.max(2, Math.floor(h * sceneScale));
      const aspect = rectInfo.width / rectInfo.height;
      const s = Math.min(1, Math.max(0.62, aspect / 1.7));
      R = 7.2 * s;
      tileH = 1.97 * s;
      tileW = tileH * (16 / 9);
      rowY = ROWS.map((y) => y * s);
      buildTargets();
      waveField?.resize(w, h);
      if (reduceRef.current) requestStatic();
    };

    let inView = true;
    let time = 0;
    let lastNow = 0;
    let lastHp = -1;
    let scrollP = 0;
    let lensX = 0.5;
    let lensY = 0.56;
    let strengthCur = 0.72;
    let clickSeen = cameraEngine.clickId;
    let waveUntil = 0;
    let waveOn = 0;
    let queued = 0;

    const proj = new Float32Array(16);
    const view = new Float32Array(16);
    const viewProj = new Float32Array(16);
    const model = new Float32Array(16);

    const clamp01 = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
    const clamp3 = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

    const draw = (frame: typeof cameraFrame, now: number, dtIn: number) => {
      if (disposed || !inView || document.hidden || gl.isContextLost()) return;
      if (pausedRef.current) return;
      const reduceNow = frame.reduced || reduceRef.current;
      const dt = lastNow ? clamp3(dtIn, 0.001, 0.05) : 0.016;
      lastNow = now;
      if (!reduceNow) time += dt;

      const scrollY = window.scrollY || 0;
      const relTop = rectInfo.topAbs - scrollY;
      const rawScroll = clamp01(-relTop / rectInfo.height, 0, 1.4);
      scrollP = reduceNow ? rawScroll : damp(scrollP, rawScroll, 8, dt);
      const hp = Math.round(clamp01(rawScroll, 0, 1) * 100) / 100;
      if (hp !== lastHp) {
        lastHp = hp;
        hero.style.setProperty("--hp", hp.toFixed(2));
      }

      // pointer and focus target for the lens
      const driftX = 0.5 + Math.sin(time * 0.17) * 0.15;
      const driftY = 0.56 + Math.cos(time * 0.13) * 0.09;
      let tx = driftX;
      let ty = driftY;
      const ptrX = cameraEngine.ptrX;
      const ptrY = cameraEngine.ptrY;
      const lx = (ptrX - rectInfo.left) / rectInfo.width;
      const ly = (ptrY - relTop) / rectInfo.height;
      const inside = !coarse && ptrX !== 0 && lx > -0.02 && lx < 1.02 && ly > -0.02 && ly < 1.02;
      if (inside) {
        tx = 0.5 + (clamp01(lx) - 0.5) * 0.9;
        ty = 0.5 + (1 - clamp01(ly) - 0.5) * 0.9;
      }
      const focusW = clamp01(frame.focusStrength);
      if (focusW > 0.03) {
        const vw = cameraEngine.vw || 1;
        const vh = cameraEngine.vh || 1;
        const fux = clamp01((frame.focusX * vw - rectInfo.left) / rectInfo.width);
        const fuy = clamp01(1 - (frame.focusY * vh - relTop) / rectInfo.height);
        const mix = focusW * 0.86;
        tx = tx + (fux - tx) * mix;
        ty = ty + (fuy - ty) * mix;
      }
      const kLens = reduceNow ? 1 : 1 - Math.exp(-dt * 6.2);
      lensX += (tx - lensX) * kLens;
      lensY += (ty - lensY) * kLens;
      const targetStrength = 0.78 + (inside ? 0.22 : 0) + focusW * 0.38 + frame.transition * 0.22;
      strengthCur = reduceNow ? targetStrength : damp(strengthCur, targetStrength, 4, dt);

      // pointer ripple click
      if (cameraEngine.clickId !== clickSeen) {
        clickSeen = cameraEngine.clickId;
        if (!reduceNow && waveField) {
          const cxu = lx;
          const cyu = 1 - ly;
          if (cxu >= 0 && cxu <= 1 && cyu >= 0 && cyu <= 1) {
            waveField.splat(cxu, cyu, 0.026, 0.3);
            waveUntil = time + 2.6;
          }
        }
      }
      if (!reduceNow && waveField) {
        /* The liquid surface only steps for an active ripple or a real focus push-in. */
        const domeOn = !coarse && focusW > 0.05;
        if (waveUntil > 0 && time > waveUntil) {
          waveField.clear();
          waveUntil = 0;
        }
        if (domeOn || waveUntil > 0) {
          waveField.step(
            { x: lensX, y: lensY, radius: 0.17 + focusW * 0.02, amp: (0.055 + focusW * 0.02) * strengthCur },
            Math.min(dt, 1 / 60),
          );
          waveOn = 1;
        } else if (waveOn > 0) {
          waveField.clear();
          waveOn = 0;
        }
      } else {
        waveOn = 0;
      }

      // ----- pass 1: thumbnail chamber -----
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, sceneW, sceneH);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.clearColor(0.012, 0.015, 0.03, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const aspect = w / h;
      const t = reduceNow ? 0 : time;
      const yaw = frame.x * 0.42 + frame.yaw * 0.4;
      const rollRad = ((frame.roll + (reduceNow ? 0 : Math.sin(t * 0.19) * 1.8)) * Math.PI) / 180;
      const fov = ((44 + scrollP * 8 - frame.zoom * 130 + frame.focusStrength * 3) * Math.PI) / 180;
      const ex = Math.sin(yaw) * 1.85 + frame.x * 0.45;
      const ey = -frame.y * 0.62 + (reduceNow ? 0 : Math.sin(t * 0.23) * 0.14) - frame.pitch * 0.55;
      const ez = -scrollP * 2.6 - frame.push * 0.9 - frame.zoom * 0.6 - frame.pulse * 0.18;
      const cx = Math.sin(yaw) * 6.5 + frame.x * 0.8;
      const cy = frame.y * 1.35;
      const cz = -R;
      const upX = Math.sin(rollRad) * 0.36;
      const upZ = Math.sin(rollRad + Math.PI / 2) * -0.02;
      setPerspective(proj, fov, aspect, 0.1, 60);
      setLookAt(view, ex, ey, ez, cx, cy, cz, upX, 1, upZ);
      mulMat(viewProj, proj, view);

      let cfx = cx - ex;
      let cfy = cy - ey;
      let cfz = cz - ez;
      const cl = Math.hypot(cfx, cfy, cfz) || 1;
      cfx /= cl;
      cfy /= cl;
      cfz /= cl;

      const rot = t * 0.05 + scrollP * 0.5 + frame.sectionProgress * 0.2 + frame.x * 0.25 + 0.12;
      const count = textures.length;

      if (count > 0) {
        gl.useProgram(sceneProg);
        gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.uniformMatrix4fv(uScene.viewProj, false, viewProj);
        gl.uniform2f(uScene.size, tileW, tileH);
        gl.uniform1f(uScene.time, t);
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform1i(uScene.tex, 0);

        for (let i = 0; i < tiles.length; i++) {
          const tile = tiles[i];
          const row = Math.floor(tile.seed / COLS);
          const th = tile.theta + rot;
          const sinT = Math.sin(th);
          const cosT = Math.cos(th);
          const sd = tile.seed;
          const wave = Math.sin(t * 1.15 + sd * 0.62 + th * 2.0);
          const bob = (wave * 0.18 + frame.y * 0.08) * (tileH / 1.97);
          const push =
            (Math.cos(t * 0.78 + sd * 0.9 + row * 0.8) * 0.2 +
              frame.focusStrength * 0.17 * Math.sin(sd * 2.1 + th * 1.4) +
              frame.pulse * 0.2 * Math.sin(th * 2.0)) *
            (tileH / 1.97);
          const breathe = 1 + Math.sin(t * 0.95 + sd * 1.3) * 0.05 + frame.focusStrength * 0.025;
          const twist = Math.sin(t * 0.7 + sd * 0.8) * 0.13 + rollRad * 0.16;
          const rad = R + push;
          const px = rad * sinT;
          const py = rowY[row] + bob;
          const pz = -rad * cosT;

          // skip tiles off screen, behind the camera, or faded out
          const dx = px - ex;
          const dy = py - ey;
          const dz = pz - ez;
          const depth = dx * cfx + dy * cfy + dz * cfz;
          if (depth < 0.8 || dx * dx + dy * dy + dz * dz > 420) continue;
          const facing = Math.abs(sinT);
          const opacity = (0.46 + 0.54 * facing + 0.06 * wave) * Math.max(0.2, 0.86 - scrollP * 0.3);
          if (opacity < 0.12) continue;

          const rtw = th + twist;
          const cs = Math.cos(rtw) * breathe;
          const sn = Math.sin(rtw) * breathe;
          model[0] = cs;
          model[1] = 0;
          model[2] = sn;
          model[3] = 0;
          model[4] = 0;
          model[5] = breathe;
          model[6] = 0;
          model[7] = 0;
          model[8] = -sn;
          model[9] = 0;
          model[10] = cs;
          model[11] = 0;
          model[12] = px;
          model[13] = py;
          model[14] = pz;
          model[15] = 1;

          const backFacing = sinT * (ex - px) - cosT * (ez - pz) < 0;
          gl.bindTexture(gl.TEXTURE_2D, textures[(tile.seed * 7 + row * 3) % count]);
          gl.uniformMatrix4fv(uScene.model, false, model);
          gl.uniform1f(uScene.flip, (tile.flip ? 1 : 0) ^ (backFacing ? 1 : 0));
          gl.uniform1f(uScene.opacity, opacity);
          gl.uniform1f(uScene.tint, (tile.seed % 11) * 0.09);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
      }

      // ----- pass 2: fisheye, lens dome, spectral dispersion -----
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(postProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, fsBuf);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, sceneTex);
      gl.uniform1i(uPost.scene, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, waveField?.texture ?? null);
      gl.uniform1i(uPost.wave, 1);
      gl.uniform2f(uPost.res, w, h);
      gl.uniform2f(uPost.lens, lensX, lensY);
      gl.uniform1f(uPost.strength, strengthCur);
      gl.uniform1f(uPost.time, t);
      gl.uniform2f(uPost.vel, clamp3(frame.vx, -1.5, 1.5), clamp3(frame.vy, -1.5, 1.5));
      gl.uniform1f(uPost.scroll, scrollP);
      gl.uniform1f(uPost.waveOn, waveOn);
      const wtex = waveField?.texel ?? [1 / 64, 1 / 64];
      const wdec = waveField?.decode ?? [1, 0];
      gl.uniform2f(uPost.waveTexel, wtex[0], wtex[1]);
      gl.uniform2f(uPost.waveDecode, wdec[0], wdec[1]);
      gl.uniform4f(uPost.cam, frame.x, frame.y, rollRad, frame.zoom * 8);
      gl.uniform4f(uPost.camFx, frame.ca, frame.exposure, frame.focusStrength, frame.motion);
      gl.uniform1f(uPost.kick, frame.transition);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const requestStatic = () => {
      if (disposed || queued) return;
      queued = window.requestAnimationFrame((now) => {
        queued = 0;
        cameraEngine.wake(200);
        draw(cameraFrame, now, 0.016);
      });
    };

    const reduceRef = { current: window.matchMedia("(prefers-reduced-motion: reduce)").matches || reduce === true };

    const removeRenderer = cameraEngine.addRenderer(draw);
    const unsubQuality = cameraEngine.subscribeQuality((next) => {
      quality = next;
      resize();
    });

    const ro = new ResizeObserver(() => resize());
    ro.observe(hero);
    resize();

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) cameraEngine.wake(400);
      },
      { threshold: 0.01 },
    );
    io.observe(hero);

    const onScroll = () => {
      if (!inView) return;
      cameraEngine.wake(300);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onReduceChange = () => {
      reduceRef.current = mqReduce.matches;
      cameraEngine.wake(300);
    };
    mqReduce.addEventListener("change", onReduceChange);

    cameraEngine.wake(900);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(queued);
      window.clearTimeout(fallbackTimer);
      removeRenderer();
      unsubQuality();
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      mqReduce.removeEventListener("change", onReduceChange);
      textures.forEach((t) => gl.deleteTexture(t));
      destroyTargets();
      waveField?.dispose();
      gl.deleteBuffer(fsBuf);
      gl.deleteBuffer(quadBuf);
      gl.deleteProgram(sceneProg);
      gl.deleteProgram(postProg);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frameUrls, booted]);

  const sparks = [38, 54, 42, 66, 58, 82, 96];

  return (
    <section
      ref={heroRef}
      id="top"
      className={styles.hero}
      data-zone
      data-cam-section="hero"
      aria-label={`${name} — thumbnail design`}
    >
      {fallback ? (
        <div className={styles.fallback} aria-hidden="true">
          {frameUrls.slice(0, 16).map((src, i) => (
            <span key={i} className={styles.fallbackTile}>
              <img src={src} alt="" loading="lazy" decoding="async" draggable={false} />
            </span>
          ))}
        </div>
      ) : (
        <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
      )}

      <span className={styles.scrim} aria-hidden="true" />

      <div className={styles.inner}>
        <motion.span
          className={styles.kicker}
          initial={{ opacity: 0, y: 10 }}
          animate={play ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
          transition={{ duration: reduce ? 0 : 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className={styles.kickerDot} aria-hidden="true" />
          {settings.eyebrow || "3,000+ thumbnails"}
        </motion.span>

        <div className={styles.brandRow}>
          <span className={styles.badge} aria-hidden="true">
            <span className={styles.badgeRing} />
            <span className={styles.badgeDisc}>
              {showLogo ? (
                <img
                  src={settings.logo}
                  alt=""
                  width={60}
                  height={60}
                  draggable={false}
                  onError={() => setBroken(true)}
                />
              ) : (
                <span className={styles.badgeInitial}>{name.slice(0, 1).toUpperCase()}</span>
              )}
            </span>
            <span className={styles.badgeGlint} />
          </span>

          <p className={styles.name}>
            <span className={styles.nameVis}>
              {chars.map((ch, i) => (
                <span key={i} className={styles.nameMask}>
                  <motion.span
                    className={styles.nameChar}
                    initial={{ y: "118%", rotateX: -65, opacity: 0 }}
                    animate={play ? { y: "0%", rotateX: 0, opacity: 1 } : { y: "118%", rotateX: -65, opacity: 0 }}
                    transition={
                      reduce ? { duration: 0 } : { delay: 0.04 + i * 0.035, duration: 0.74, ease: [0.16, 1, 0.3, 1] }
                    }
                  >
                    {ch === " " ? "\u00A0" : ch}
                  </motion.span>
                </span>
              ))}
            </span>
          </p>
        </div>

        <motion.h1
          className={styles.headline}
          initial="hidden"
          animate={play ? "show" : "hidden"}
          variants={headlineWrap}
          data-cam-focus="heading"
        >
          <span className={ink.srOnly}>{headlineFull}</span>
          <span className={styles.headlineVis} aria-hidden="true">
            <span className={styles.headLine}>
              {headWords.map((word, i) => (
                <span key={`h-${i}`} className={styles.wordMask}>
                  <motion.span className={styles.word} variants={wordVar}>
                    {word}
                  </motion.span>
                </span>
              ))}
            </span>
            <span className={styles.accentLine}>
              <span className={styles.accentWords}>
                {accentWords.map((word, i) => (
                  <span key={`a-${i}`} className={`${styles.wordMask} ${styles.accentMask}`}>
                    <motion.span className={`${styles.word} ${styles.accentWord}`} variants={wordVar}>
                      {word}
                    </motion.span>
                  </span>
                ))}
              </span>
              <motion.svg
                className={styles.swash}
                viewBox="0 0 420 16"
                preserveAspectRatio="none"
                aria-hidden="true"
                initial={{ opacity: 0 }}
                animate={play ? { opacity: 1 } : { opacity: 0 }}
              >
                <defs>
                  <linearGradient id="swashHolo" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#7cecff" />
                    <stop offset="45%" stopColor="#9c8cff" />
                    <stop offset="100%" stopColor="#ff7be2" />
                  </linearGradient>
                </defs>
                <motion.path
                  d="M 4 10 C 36 2, 70 15, 104 9 S 172 2, 210 9 S 282 15, 316 8 S 384 4, 416 9"
                  fill="none"
                  stroke="url(#swashHolo)"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={play ? { pathLength: 1 } : { pathLength: 0 }}
                  transition={{ delay: reduce ? 0 : 0.82, duration: reduce ? 0 : 0.9, ease: "easeInOut" }}
                />
              </motion.svg>
            </span>
          </span>
        </motion.h1>

        <motion.p
          className={styles.sub}
          initial={{ opacity: 0, y: 12 }}
          animate={play ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          transition={{ delay: reduce ? 0 : 0.68, duration: reduce ? 0 : 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className={styles.subLead}>Delivery within 48 hours.</span>{" "}
          Thumbnails and titles designed to increase your CTR and maximize the performance of each video. No AI, no
          freelancers to manage, no hassle. We take care of everything.
        </motion.p>

        <motion.div
          className={styles.ctas}
          initial={{ opacity: 0, y: 16 }}
          animate={play ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
          transition={{ delay: reduce ? 0 : 0.56, duration: reduce ? 0 : 0.55, ease: [0.16, 1, 0.3, 1] }}
        >
          <InkButton href="#work" size="lg" variant="accent">
            {settings.ctaLabel || "See the portfolio"}
            <ArrowUpRight size={17} aria-hidden="true" />
          </InkButton>
          <InkButton href="#proof" size="lg" variant="ghost">
            {settings.ctaSecondary || "See the proof"}
            <Play size={15} aria-hidden="true" />
          </InkButton>
        </motion.div>
      </div>

      <motion.div
        className={styles.stats}
        aria-hidden="true"
        data-cam-parallax="far"
        initial={{ opacity: 0, y: 18 }}
        animate={play ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
        transition={{ delay: reduce ? 0 : 0.9, duration: reduce ? 0 : 0.6, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className={styles.stat} data-cam-focus="stat" data-cam-magnetic="0.3">
          <span className={styles.statLabel}>CTR</span>
          <strong className={styles.statNum}>
            <CountUp value="9.4%" play={play} reduce={reduce === true} />
          </strong>
          <span className={styles.statDelta}>▲ 2.1 pts</span>
          <span className={styles.statSpark}>
            {sparks.map((v, i) => (
              <i key={i} style={{ "--h": `${v}%` } as CSSProperties} />
            ))}
          </span>
        </div>
        <div className={styles.stat} data-cam-focus="stat" data-cam-magnetic="0.3">
          <span className={styles.statLabel}>Subscribers</span>
          <strong className={styles.statNum}>
            <CountUp value="12.8K" play={play} reduce={reduce === true} />
          </strong>
          <span className={styles.statDelta}>▲ 940 this week</span>
          <span className={styles.statSpark}>
            {[44, 36, 52, 48, 64, 58, 88].map((v, i) => (
              <i key={i} style={{ "--h": `${v}%` } as CSSProperties} />
            ))}
          </span>
        </div>
        <div className={styles.stat} data-cam-focus="stat" data-cam-magnetic="0.3">
          <span className={styles.statLabel}>Views</span>
          <strong className={styles.statNum}>
            <CountUp value="2.4M" play={play} reduce={reduce === true} />
          </strong>
          <span className={styles.statDelta}>▲ 18% on last drop</span>
          <span className={styles.statSpark}>
            {[30, 48, 40, 62, 54, 78, 92].map((v, i) => (
              <i key={i} style={{ "--h": `${v}%` } as CSSProperties} />
            ))}
          </span>
        </div>
      </motion.div>

      <motion.span
        className={styles.scrollCue}
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={play ? { opacity: 1 } : { opacity: 0 }}
        transition={{ delay: reduce ? 0 : 1.05, duration: 0.5 }}
      >
        <i />
      </motion.span>
    </section>
  );
}
