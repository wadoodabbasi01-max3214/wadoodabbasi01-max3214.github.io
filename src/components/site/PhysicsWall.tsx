"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Hand, RotateCcw, Shuffle } from "lucide-react";
import { DEMO_REVIEWS } from "@/lib/fixtures";
import { cx } from "@/lib/utils";
import styles from "./site.module.css";

export type PhysicsCard = {
  id: string;
  image: string;
  title: string;
  category: string;
  result?: string;
};

type Vec3 = [number, number, number];

type Cloth = {
  id: string;
  cols: number;
  rows: number;
  count: number;
  pos: Float32Array;
  prev: Float32Array;
  normals: Float32Array;
  localX: Float32Array;
  localZ: Float32Array;
  uvs: Float32Array;
  indices: Uint16Array;
  ca: Int32Array;
  cb: Int32Array;
  crest: Float32Array;
  homeX: number;
  homeZ: number;
  homeYaw: number;
  slot: number;
  row: number;
  seed: number;
  tex: WebGLTexture | null;
  centroid: Vec3;
  spread: number;
  gust: number;
  posBuf: WebGLBuffer;
  normBuf: WebGLBuffer;
  uvBuf: WebGLBuffer;
  idxBuf: WebGLBuffer;
};

type DragState = {
  pointerId: number;
  clothIndex: number;
  vertexIndex: number;
  planePoint: Vec3;
  planeNormal: Vec3;
  target: Vec3;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  lastT: number;
  vx: number;
  vy: number;
  moved: boolean;
  downT: number;
};

type Camera = {
  eye: Vec3;
  target: Vec3;
  forward: Vec3;
  right: Vec3;
  up: Vec3;
  tanHalf: number;
  aspect: number;
  w: number;
  h: number;
  viewProj: Float32Array;
};

const CAM_EYE: Vec3 = [0, 9.4, 7.2];
const CAM_TARGET: Vec3 = [0, 0, -0.5];
const CAM_FOV = (36 * Math.PI) / 180;
const GRAVITY = -10.5;
const FLOOR_Y = 0.012;
const SUBSTEPS = 2;
const ITERATIONS = 3;
const DEFAULT_ACCENT: [number, number, number] = [0.14, 0.28, 0.96];

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function dot(a: Vec3, b: Vec3) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function makeCamera(aspect: number): Camera {
  const eye = CAM_EYE;
  const target = CAM_TARGET;
  const forward = normalize([target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]]);
  const right = normalize(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const tanHalf = Math.tan(CAM_FOV / 2);
  const f = 1 / tanHalf;
  const near = 0.1;
  const far = 60;
  const nf = 1 / (near - far);
  const proj = new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);
  const view = new Float32Array([
    right[0], up[0], -forward[0], 0,
    right[1], up[1], -forward[1], 0,
    right[2], up[2], -forward[2], 0,
    -dot(right, eye), -dot(up, eye), dot(forward, eye), 1,
  ]);
  const viewProj = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      viewProj[c * 4 + r] =
        proj[r] * view[c * 4] +
        proj[4 + r] * view[c * 4 + 1] +
        proj[8 + r] * view[c * 4 + 2] +
        proj[12 + r] * view[c * 4 + 3];
    }
  }
  return { eye, target, forward, right, up, tanHalf, aspect, w: 1, h: 1, viewProj };
}

function projectPoint(cam: Camera, x: number, y: number, z: number, out: Float32Array) {
  const rx = x - cam.eye[0];
  const ry = y - cam.eye[1];
  const rz = z - cam.eye[2];
  const xc = rx * cam.right[0] + ry * cam.right[1] + rz * cam.right[2];
  const yc = rx * cam.up[0] + ry * cam.up[1] + rz * cam.up[2];
  const zc = rx * cam.forward[0] + ry * cam.forward[1] + rz * cam.forward[2];
  if (zc < 0.1) {
    out[0] = 0;
    out[1] = 0;
    out[2] = zc;
    out[3] = 0;
    return;
  }
  const ndcX = xc / (zc * cam.tanHalf * cam.aspect);
  const ndcY = yc / (zc * cam.tanHalf);
  out[0] = (ndcX * 0.5 + 0.5) * cam.w;
  out[1] = (1 - (ndcY * 0.5 + 0.5)) * cam.h;
  out[2] = zc;
  out[3] = 1;
}

function pointerRay(cam: Camera, sx: number, sy: number): Vec3 {
  const ndcX = (sx / cam.w) * 2 - 1;
  const ndcY = 1 - (sy / cam.h) * 2;
  const dir: Vec3 = [
    cam.forward[0] + cam.right[0] * ndcX * cam.tanHalf * cam.aspect + cam.up[0] * ndcY * cam.tanHalf,
    cam.forward[1] + cam.right[1] * ndcX * cam.tanHalf * cam.aspect + cam.up[1] * ndcY * cam.tanHalf,
    cam.forward[2] + cam.right[2] * ndcX * cam.tanHalf * cam.aspect + cam.up[2] * ndcY * cam.tanHalf,
  ];
  return normalize(dir);
}

function slotLayout(count: number, aspect: number, hero = false): {
  cols: number;
  slots: { x: number; z: number; width: number; length: number }[];
} {
  const portrait = aspect < 0.95;
  const cols = portrait ? 2 : count <= 4 ? 2 : count <= 6 ? 3 : 4;
  const rows = Math.ceil(count / cols);
  let wide: number;
  let gapX: number;
  let gapZ: number;
  if (hero) {
    wide = portrait ? 2.5 : 2.8;
    gapX = portrait ? 2.78 : 3.24;
    gapZ = portrait ? 1.98 : 2.06;
  } else if (portrait) {
    wide = 2.34;
    gapX = 2.62;
    gapZ = 1.92;
  } else if (count <= 6) {
    wide = 2.62;
    gapX = 3.02;
    gapZ = 2.02;
  } else {
    wide = 2.86;
    gapX = 3.3;
    gapZ = 2.06;
  }
  const deep = wide / 1.78;
  const slots: { x: number; z: number; width: number; length: number }[] = [];
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const inRow = Math.min(cols, count - row * cols);
    const offset = (inRow - 1) / 2;
    const jitterX = (((i * 37) % 11) - 5) * 0.03;
    const jitterZ = (((i * 53) % 9) - 4) * 0.035;
    slots.push({
      x: (col - offset) * gapX + (rows > 1 ? (row % 2 === 0 ? 0.28 : -0.28) : 0) + jitterX,
      z: -((rows - 1) / 2) * gapZ + row * gapZ - 0.28 + jitterZ,
      width: wide * (0.95 + ((i * 29) % 7) * 0.014),
      length: deep * (0.94 + ((i * 17) % 5) * 0.02),
    });
  }
  return { cols, slots };
}

function buildClothGeometry(
  cols: number,
  rows: number,
  width: number,
  length: number,
): {
  localX: Float32Array;
  localZ: Float32Array;
  uvs: Float32Array;
  indices: Uint16Array;
  ca: Int32Array;
  cb: Int32Array;
  crest: Float32Array;
} {
  const count = cols * rows;
  const localX = new Float32Array(count);
  const localZ = new Float32Array(count);
  const uvs = new Float32Array(count * 2);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      localX[i] = (c / (cols - 1) - 0.5) * width;
      localZ[i] = (r / (rows - 1) - 0.5) * length;
      uvs[i * 2] = c / (cols - 1);
      uvs[i * 2 + 1] = r / (rows - 1);
    }
  }
  const indices = new Uint16Array((cols - 1) * (rows - 1) * 6);
  let ptr = 0;
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = a + cols;
      const e = d + 1;
      indices[ptr++] = a;
      indices[ptr++] = d;
      indices[ptr++] = b;
      indices[ptr++] = b;
      indices[ptr++] = d;
      indices[ptr++] = e;
    }
  }
  const caList: number[] = [];
  const cbList: number[] = [];
  const restList: number[] = [];
  const dx = width / (cols - 1);
  const dz = length / (rows - 1);
  const slack = 0.85;
  const push = (a: number, b: number, rest: number) => {
    caList.push(a);
    cbList.push(b);
    restList.push(rest);
  };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (c < cols - 1) push(i, i + 1, dx * slack);
      if (r < rows - 1) push(i, i + cols, dz * slack);
      if (c < cols - 1 && r < rows - 1) {
        push(i, i + cols + 1, Math.hypot(dx, dz) * slack * 0.99);
        push(i + 1, i + cols, Math.hypot(dx, dz) * slack * 0.99);
      }
      if (c < cols - 2) push(i, i + 2, dx * 2 * slack);
      if (r < rows - 2) push(i, i + cols * 2, dz * 2 * slack);
    }
  }
  return {
    localX,
    localZ,
    uvs,
    indices,
    ca: Int32Array.from(caList),
    cb: Int32Array.from(cbList),
    crest: Float32Array.from(restList),
  };
}

function placeCloth(cloth: Cloth, x: number, z: number, yaw: number, drop: number, rippled: boolean) {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const { cols, count, localX, localZ, pos, prev } = cloth;
  for (let i = 0; i < count; i++) {
    const c = i % cols;
    const r = (i / cols) | 0;
    const lx = localX[i];
    const lz = localZ[i];
    const wx = x + lx * cy + lz * sy;
    const wz = z - lx * sy + lz * cy;
    const ripple =
      (rippled
        ? 0.055 * Math.sin(c * 0.95 + cloth.seed) * Math.cos(r * 0.85 + cloth.seed * 0.7) +
          0.03 * Math.sin(c * 0.45 + r * 0.7 + cloth.seed * 1.9)
        : 0) +
      0.014 * Math.sin(c * 0.5 + cloth.seed * 2.1);
    const wy = FLOOR_Y + Math.max(0, drop) + Math.max(0, ripple);
    pos[i * 3] = wx;
    pos[i * 3 + 1] = wy;
    pos[i * 3 + 2] = wz;
    prev[i * 3] = wx;
    prev[i * 3 + 1] = wy;
    prev[i * 3 + 2] = wz;
  }
}

function computeNormals(cloth: Cloth) {
  const { cols, rows, pos, normals } = cloth;
  normals.fill(0);
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const i00 = r * cols + c;
      const i10 = i00 + 1;
      const i01 = i00 + cols;
      const i11 = i01 + 1;
      const ax = pos[i10 * 3] - pos[i00 * 3];
      const ay = pos[i10 * 3 + 1] - pos[i00 * 3 + 1];
      const az = pos[i10 * 3 + 2] - pos[i00 * 3 + 2];
      const bx = pos[i01 * 3] - pos[i00 * 3];
      const by = pos[i01 * 3 + 1] - pos[i00 * 3 + 1];
      const bz = pos[i01 * 3 + 2] - pos[i00 * 3 + 2];
      const nx = by * az - bz * ay;
      const ny = bz * ax - bx * az;
      const nz = bx * ay - by * ax;
      let o0 = i00 * 3;
      normals[o0] += nx;
      normals[o0 + 1] += ny;
      normals[o0 + 2] += nz;
      o0 = i10 * 3;
      normals[o0] += nx;
      normals[o0 + 1] += ny;
      normals[o0 + 2] += nz;
      o0 = i01 * 3;
      normals[o0] += nx;
      normals[o0 + 1] += ny;
      normals[o0 + 2] += nz;
      o0 = i11 * 3;
      normals[o0] += nx;
      normals[o0 + 1] += ny;
      normals[o0 + 2] += nz;
    }
  }
  for (let i = 0; i < cloth.count; i++) {
    const o = i * 3;
    const nx0 = normals[o];
    const ny0 = normals[o + 1];
    const nz0 = normals[o + 2];
    const len = Math.sqrt(nx0 * nx0 + ny0 * ny0 + nz0 * nz0) || 1;
    let nx = normals[o] / len;
    let ny = normals[o + 1] / len;
    let nz = normals[o + 2] / len;
    if (ny < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    normals[o] = nx;
    normals[o + 1] = ny;
    normals[o + 2] = nz;
  }
}

function solveCloth(
  cloth: Cloth,
  dt: number,
  time: number,
  pinIndex: number,
  pinTarget: Vec3 | null,
) {
  const { count, pos, prev, ca, cb, crest } = cloth;
  const dt2 = dt * dt;
  const damping = 0.991;
  const windT = time * 0.85 + cloth.seed;
  const windX = Math.sin(windT * 1.1) * 1.1 + Math.sin(windT * 2.3 + 1.7) * 0.55;
  const windZ = Math.cos(windT * 0.9 + 0.6) * 0.7;
  const windY = (Math.sin(windT * 1.7 + 2.1) * 0.5 + 0.5) * 0.55;
  const gust = cloth.gust;
  cloth.gust *= 0.94;
  const pin = pinTarget ? pinIndex : -1;
  const pinX = pinTarget ? pinTarget[0] : 0;
  const pinY = pinTarget ? pinTarget[1] : 0;
  const pinZ = pinTarget ? pinTarget[2] : 0;

  for (let i = 0; i < count; i++) {
    const o = i * 3;
    if (i === pin) {
      pos[o] = pinX;
      pos[o + 1] = pinY;
      pos[o + 2] = pinZ;
      prev[o] = pinX;
      prev[o + 1] = pinY;
      prev[o + 2] = pinZ;
      continue;
    }
    const x = pos[o];
    const y = pos[o + 1];
    const z = pos[o + 2];
    const vx = (x - prev[o]) * damping;
    const vy = (y - prev[o + 1]) * damping;
    const vz = (z - prev[o + 2]) * damping;
    prev[o] = x;
    prev[o + 1] = y;
    prev[o + 2] = z;
    const phase = x * 0.8 + z * 1.15 + windT;
    const flutter = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(phase))) * (1 + gust * 3.5);
    const ax = (windX * flutter + gust * 2.4 * Math.sin(phase * 1.9)) * dt2;
    const ay = (GRAVITY + (windY * flutter + gust * 4.2 * (0.5 + 0.5 * Math.cos(phase * 1.4))) * 2.2) * dt2;
    const az = (windZ * flutter + gust * 1.4 * Math.cos(phase * 1.6)) * dt2;
    pos[o] = x + vx + ax;
    pos[o + 1] = y + vy + ay;
    pos[o + 2] = z + vz + az;
  }

  for (let iter = 0; iter < ITERATIONS; iter++) {
    for (let k = 0; k < ca.length; k++) {
      const ia = ca[k];
      const ib = cb[k];
      const oa = ia * 3;
      const ob = ib * 3;
      const dx = pos[ob] - pos[oa];
      const dy = pos[ob + 1] - pos[oa + 1];
      const dz = pos[ob + 2] - pos[oa + 2];
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
      const rest = crest[k];
      const diff = ((dist - rest) / dist) * 0.5;
      const pinA = ia === pin;
      const pinB = ib === pin;
      if (pinA && pinB) continue;
      if (!pinA && !pinB) {
        pos[oa] += dx * diff;
        pos[oa + 1] += dy * diff;
        pos[oa + 2] += dz * diff;
        pos[ob] -= dx * diff;
        pos[ob + 1] -= dy * diff;
        pos[ob + 2] -= dz * diff;
      } else if (pinA) {
        pos[ob] -= dx * diff * 2;
        pos[ob + 1] -= dy * diff * 2;
        pos[ob + 2] -= dz * diff * 2;
      } else {
        pos[oa] += dx * diff * 2;
        pos[oa + 1] += dy * diff * 2;
        pos[oa + 2] += dz * diff * 2;
      }
    }
    for (let i = 0; i < count; i++) {
      if (i === pin) continue;
      const o = i * 3;
      if (pos[o + 1] < FLOOR_Y) {
        const vx = pos[o] - prev[o];
        const vz = pos[o + 2] - prev[o + 2];
        pos[o + 1] = FLOOR_Y;
        prev[o + 1] = FLOOR_Y;
        prev[o] = pos[o] - vx * 0.42;
        prev[o + 2] = pos[o + 2] - vz * 0.42;
      }
      if (pos[o] > 6.8) pos[o] = 6.8;
      else if (pos[o] < -6.8) pos[o] = -6.8;
      if (pos[o + 2] > 4.4) pos[o + 2] = 4.4;
      else if (pos[o + 2] < -6.2) pos[o + 2] = -6.2;
    }
  }
}

function updateCentroid(cloth: Cloth) {
  const { count, pos, centroid, localX } = cloth;
  let sx = 0;
  let sy = 0;
  let sz = 0;
  for (let i = 0; i < count; i++) {
    sx += pos[i * 3];
    sy += pos[i * 3 + 1];
    sz += pos[i * 3 + 2];
  }
  centroid[0] = sx / count;
  centroid[1] = sy / count;
  centroid[2] = sz / count;
  let spread = 1;
  for (let i = 0; i < count; i += 3) {
    const dx = pos[i * 3] - centroid[0];
    const dz = pos[i * 3 + 2] - centroid[2];
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d > spread) spread = d;
  }
  cloth.spread = spread + Math.abs(localX[0]) * 0.1;
}

const CLOTH_VERT = `
attribute vec3 aPos;
attribute vec3 aNormal;
attribute vec2 aUv;
uniform mat4 uViewProj;
varying vec3 vNormal;
varying vec3 vWorld;
varying vec2 vUv;
void main() {
  vWorld = aPos;
  vNormal = aNormal;
  vUv = aUv;
  gl_Position = uViewProj * vec4(aPos, 1.0);
}
`;

const CLOTH_FRAG = `
precision mediump float;
uniform sampler2D uTex;
uniform float uHasTex;
uniform vec3 uLightDir;
uniform vec3 uCamPos;
uniform vec3 uAccent;
varying vec3 vNormal;
varying vec3 vWorld;
varying vec2 vUv;
void main() {
  vec2 uv = vUv;
  float r = 0.06;
  vec2 q = abs(uv - 0.5) - vec2(0.5 - r);
  float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  float alpha = 1.0 - smoothstep(-0.006, 0.006, dist);
  if (alpha < 0.02) discard;
  vec3 N = normalize(vNormal);
  vec3 L = normalize(uLightDir);
  vec3 V = normalize(uCamPos - vWorld);
  float diff = max(dot(N, L), 0.0);
  float fill = max(dot(N, normalize(vec3(-0.55, 0.45, -0.35))), 0.0);
  float rim = pow(1.0 - max(dot(N, V), 0.0), 2.4);
  float fold = clamp(vWorld.y * 1.45, 0.0, 0.42);
  float spec = pow(max(dot(N, normalize(L + V)), 0.0), 26.0);
  vec3 base = uHasTex > 0.5 ? texture2D(uTex, uv).rgb : vec3(0.78, 0.75, 0.7);
  float crease = smoothstep(0.06, 0.44, fold);
  vec3 col = base * (0.56 + 0.6 * diff + 0.18 * fill + fold * 0.46);
  col *= mix(0.8, 1.08, crease);
  col += vec3(1.0, 0.96, 0.88) * spec * 0.36;
  col += vec3(0.16, 0.2, 0.3) * rim;
  col += uAccent * rim * 0.2;
  float hem = smoothstep(0.0, 0.028, min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y)));
  col *= mix(0.66, 1.0, hem);
  float n = fract(sin(dot(uv * 512.0, vec2(12.9898, 78.233))) * 43758.5453);
  col += (n - 0.5) * 0.028;
  gl_FragColor = vec4(col, alpha);
}
`;

const FLOOR_VERT = `
attribute vec3 aPos;
uniform mat4 uViewProj;
varying vec2 vXZ;
void main() {
  vXZ = aPos.xz;
  gl_Position = uViewProj * vec4(aPos, 1.0);
}
`;

const FLOOR_FRAG = `
precision mediump float;
varying vec2 vXZ;
uniform vec3 uAccent;
void main() {
  float r = length(vec2(vXZ.x * 0.72, vXZ.y + 0.42));
  float pool = smoothstep(8.4, 0.3, r);
  vec3 dark = vec3(0.036, 0.03, 0.048);
  vec3 warm = vec3(0.17, 0.14, 0.21);
  vec3 col = mix(dark, warm, pool);
  col += uAccent * 0.07 * smoothstep(4.8, 0.0, r);
  float weave = sin(vXZ.x * 5.2) * sin(vXZ.y * 5.2);
  col += weave * 0.01 * pool;
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  col += (n - 0.5) * 0.022;
  gl_FragColor = vec4(col, 1.0);
}
`;

const SHADOW_VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const SHADOW_FRAG = `
precision mediump float;
varying vec2 vUv;
uniform float uAlpha;
void main() {
  float d = length(vUv - 0.5);
  float a = smoothstep(0.5, 0.08, d) * uAlpha;
  gl_FragColor = vec4(0.055, 0.06, 0.08, a);
}
`;

const CLOTH_SHADOW_VERT = `
attribute vec3 aPos;
attribute vec2 aUv;
uniform mat4 uViewProj;
uniform float uFloor;
varying float vAlpha;
varying vec2 vUv;
void main() {
  float h = max(0.0, aPos.y - uFloor);
  vec3 p = vec3(aPos.x - h * 0.26, uFloor - 0.002, aPos.z - h * 0.2);
  vUv = aUv;
  vAlpha = mix(0.68, 0.14, clamp(h / 1.4, 0.0, 1.0));
  gl_Position = uViewProj * vec4(p, 1.0);
}
`;

const CLOTH_SHADOW_FRAG = `
precision mediump float;
varying float vAlpha;
varying vec2 vUv;
void main() {
  vec2 d = min(vUv, 1.0 - vUv);
  float edge = smoothstep(0.0, 0.14, min(d.x, d.y));
  float core = 0.55 + 0.45 * smoothstep(0.0, 0.42, min(d.x, d.y));
  gl_FragColor = vec4(0.07, 0.075, 0.09, vAlpha * edge * core);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl: WebGLRenderingContext, vertSrc: string, fragSrc: string) {
  const vert = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  if (!vert || !frag) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  gl.deleteShader(vert);
  gl.deleteShader(frag);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function readAccent(stage: HTMLElement): [number, number, number] {
  const raw = getComputedStyle(stage).getPropertyValue("--accent").trim();
  const match = /^#?([0-9a-fA-F]{6})$/.exec(raw);
  if (!match) return DEFAULT_ACCENT;
  const hex = match[1];
  return [
    parseInt(hex.slice(0, 2), 16) / 255,
    parseInt(hex.slice(2, 4), 16) / 255,
    parseInt(hex.slice(4, 6), 16) / 255,
  ];
}

export default function PhysicsWall({
  cards,
  mode = "wall",
}: {
  cards: PhysicsCard[];
  mode?: "wall" | "hero";
}) {
  const heroMode = mode === "hero";
  const reduce = useReducedMotionSafe();
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bubbleRefs = useRef<Array<HTMLDivElement | null>>([]);
  const actionsRef = useRef<{ shuffle: () => void; reset: () => void } | null>(null);
  const [limit, setLimit] = useState(8);
  const [fallback, setFallback] = useState(false);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const update = () => {
      const width = window.innerWidth;
      setLimit(width <= 519 ? 4 : width <= 899 ? 6 : 8);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const visibleCards = useMemo(() => cards.slice(0, limit), [cards, limit]);
  const isStatic = reduce || fallback;

  useEffect(() => {
    if (reduce) return;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas || visibleCards.length === 0) return;

    const gl = (canvas.getContext("webgl2", { antialias: true, alpha: true, powerPreference: "high-performance" }) ||
      canvas.getContext("webgl", { antialias: true, alpha: true, powerPreference: "high-performance" })) as
      | WebGLRenderingContext
      | WebGL2RenderingContext
      | null;
    if (!gl) {
      setFallback(true);
      return;
    }

    const clothProgram = createProgram(gl, CLOTH_VERT, CLOTH_FRAG);
    const shadowProgram = createProgram(gl, SHADOW_VERT, SHADOW_FRAG);
    const clothShadowProgram = createProgram(gl, CLOTH_SHADOW_VERT, CLOTH_SHADOW_FRAG);
    if (!clothProgram || !shadowProgram || !clothShadowProgram) {
      setFallback(true);
      return;
    }

    const accent = readAccent(stage);
    const lightDir = normalize([0.36, 0.82, 0.45]);
    const uniforms = {
      cloth: {
        viewProj: gl.getUniformLocation(clothProgram, "uViewProj"),
        tex: gl.getUniformLocation(clothProgram, "uTex"),
        hasTex: gl.getUniformLocation(clothProgram, "uHasTex"),
        lightDir: gl.getUniformLocation(clothProgram, "uLightDir"),
        camPos: gl.getUniformLocation(clothProgram, "uCamPos"),
        accent: gl.getUniformLocation(clothProgram, "uAccent"),
      },
      shadow: {
        alpha: gl.getUniformLocation(shadowProgram, "uAlpha"),
      },
      clothShadow: {
        viewProj: gl.getUniformLocation(clothShadowProgram, "uViewProj"),
        floor: gl.getUniformLocation(clothShadowProgram, "uFloor"),
      },
    };
    const clothLoc = {
      pos: gl.getAttribLocation(clothProgram, "aPos"),
      normal: gl.getAttribLocation(clothProgram, "aNormal"),
      uv: gl.getAttribLocation(clothProgram, "aUv"),
    };
    const shadowLoc = gl.getAttribLocation(shadowProgram, "aPos");
    const clothShadowLoc = {
      pos: gl.getAttribLocation(clothShadowProgram, "aPos"),
      uv: gl.getAttribLocation(clothShadowProgram, "aUv"),
    };

    const shadowQuad = new Float32Array(12);
    const shadowBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, shadowBuf);
    gl.bufferData(gl.ARRAY_BUFFER, shadowQuad, gl.DYNAMIC_DRAW);

    const count = visibleCards.length;
    const portrait = stage.clientWidth < 560 || stage.clientHeight > stage.clientWidth * 1.15;
    const cols = portrait ? 11 : 16;
    const rows = portrait ? 7 : 9;
    const layoutInfo = slotLayout(count, stage.clientWidth / Math.max(1, stage.clientHeight), heroMode);
    const slots = layoutInfo.slots;

    const cloths: Cloth[] = visibleCards.map((card, index) => {
      const slot = slots[index];
      const geom = buildClothGeometry(cols, rows, slot.width, slot.length);
      const yaw = ((index % 2 === 0 ? 1 : -1) * (0.16 + ((index * 13) % 5) * 0.035)) + slot.x * 0.03;
      const cloth: Cloth = {
        id: card.id,
        cols,
        rows,
        count: cols * rows,
        pos: new Float32Array(cols * rows * 3),
        prev: new Float32Array(cols * rows * 3),
        normals: new Float32Array(cols * rows * 3),
        localX: geom.localX,
        localZ: geom.localZ,
        uvs: geom.uvs,
        indices: geom.indices,
        ca: geom.ca,
        cb: geom.cb,
        crest: geom.crest,
        homeX: slot.x,
        homeZ: slot.z,
        homeYaw: yaw,
        slot: index,
        row: Math.floor(index / layoutInfo.cols),
        seed: index * 1.73 + 0.6,
        tex: null,
        centroid: [slot.x, 0, slot.z],
        spread: slot.width * 0.55,
        gust: 0,
        posBuf: gl.createBuffer() as WebGLBuffer,
        normBuf: gl.createBuffer() as WebGLBuffer,
        uvBuf: gl.createBuffer() as WebGLBuffer,
        idxBuf: gl.createBuffer() as WebGLBuffer,
      };
      placeCloth(cloth, slot.x, slot.z, yaw, heroMode ? 0.95 + index * 0.24 : 0.35 + (index % 4) * 0.14, true);
      computeNormals(cloth);
      gl.bindBuffer(gl.ARRAY_BUFFER, cloth.uvBuf);
      gl.bufferData(gl.ARRAY_BUFFER, cloth.uvs, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, cloth.posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, cloth.pos, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, cloth.normBuf);
      gl.bufferData(gl.ARRAY_BUFFER, cloth.normals, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, cloth.idxBuf);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, cloth.indices, gl.STATIC_DRAW);
      return cloth;
    });

    let disposed = false;
    const anisoExt =
      gl.getExtension("EXT_texture_filter_anisotropic") ||
      gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic");
    const maxAniso = anisoExt ? Math.min(4, gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number) : 1;

    const uploadTexture = (img: HTMLImageElement, cloth: Cloth) => {
      if (disposed) return;
      const size = 512;
      const off = document.createElement("canvas");
      off.width = size;
      off.height = size;
      const ctx = off.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, size, size);
      const tex = gl.createTexture();
      if (!tex) return;
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, off);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (maxAniso > 1 && anisoExt) {
        gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
      }
      gl.generateMipmap(gl.TEXTURE_2D);
      cloth.tex = tex;
    };

    visibleCards.forEach((card, index) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => uploadTexture(img, cloths[index]);
      img.src = card.image;
    });

    const cam = makeCamera(1);
    let dpr = 1;
    const resize = () => {
      const rect = stage.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      dpr = Math.min(window.devicePixelRatio || 1, rect.width < 600 ? 1.5 : 1.75);
      const w = Math.round(rect.width * dpr);
      const h = Math.round(rect.height * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      cam.w = rect.width;
      cam.h = rect.height;
      const next = makeCamera(rect.width / rect.height);
      Object.assign(cam, next, { w: rect.width, h: rect.height });
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
    };
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(stage);

    let drag: DragState | null = null;
    const projected = new Float32Array(4);
    const bubblePos = new Float32Array(4);
    const stageRectHolder = { left: 0, top: 0 };

    const clientToLocal = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      stageRectHolder.left = rect.left;
      stageRectHolder.top = rect.top;
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    const findNearestVertex = (sx: number, sy: number) => {
      let bestCloth = -1;
      let bestVertex = -1;
      let bestDist = 64 * 64;
      for (let ci = 0; ci < cloths.length; ci++) {
        const cloth = cloths[ci];
        const { count, pos } = cloth;
        projectPoint(cam, cloth.centroid[0], cloth.centroid[1], cloth.centroid[2], projected);
        const cdx = projected[0] - sx;
        const cdy = projected[1] - sy;
        if (cdx * cdx + cdy * cdy > 300 * 300) continue;
        for (let i = 0; i < count; i++) {
          const o = i * 3;
          projectPoint(cam, pos[o], pos[o + 1], pos[o + 2], projected);
          if (!projected[3]) continue;
          const dx = projected[0] - sx;
          const dy = projected[1] - sy;
          const d2 = dx * dx + dy * dy;
          if (d2 < bestDist) {
            bestDist = d2;
            bestCloth = ci;
            bestVertex = i;
          }
        }
      }
      return { cloth: bestCloth, vertex: bestVertex };
    };

    const rayPlane = (dir: Vec3, point: Vec3, normal: Vec3): Vec3 | null => {
      const denom = dot(dir, normal);
      if (Math.abs(denom) < 1e-5) return null;
      const t = dot([point[0] - cam.eye[0], point[1] - cam.eye[1], point[2] - cam.eye[2]], normal) / denom;
      if (t < 0.1) return null;
      return [cam.eye[0] + dir[0] * t, cam.eye[1] + dir[1] * t, cam.eye[2] + dir[2] * t];
    };

    const onPointerDown = (event: PointerEvent) => {
      if (drag) return;
      const local = clientToLocal(event.clientX, event.clientY);
      const hit = findNearestVertex(local.x, local.y);
      if (hit.cloth < 0) return;
      const cloth = cloths[hit.cloth];
      const o = hit.vertex * 3;
      const point: Vec3 = [cloth.pos[o], cloth.pos[o + 1], cloth.pos[o + 2]];
      drag = {
        pointerId: event.pointerId,
        clothIndex: hit.cloth,
        vertexIndex: hit.vertex,
        planePoint: point,
        planeNormal: cam.forward,
        target: [point[0], point[1], point[2]],
        startX: local.x,
        startY: local.y,
        lastX: local.x,
        lastY: local.y,
        lastT: performance.now(),
        vx: 0,
        vy: 0,
        moved: false,
        downT: performance.now(),
      };
      canvas.setPointerCapture?.(event.pointerId);
      stage.dataset.grabbing = "true";
      event.preventDefault();
    };

    let lastHoverCheck = 0;
    const onPointerMove = (event: PointerEvent) => {
      const local = clientToLocal(event.clientX, event.clientY);
      if (!drag) {
        const now = performance.now();
        if (now - lastHoverCheck < 70) return;
        lastHoverCheck = now;
        const hit = findNearestVertex(local.x, local.y);
        const hovering = hit.cloth >= 0 ? "1" : "0";
        if (hit.cloth >= 0) {
          const c = cloths[hit.cloth];
          c.gust = Math.max(c.gust, heroMode ? 0.22 : 0.16);
        }
        if (canvas.dataset.hover !== hovering) {
          canvas.dataset.hover = hovering;
          canvas.style.cursor = hit.cloth >= 0 ? "grab" : "default";
        }
        return;
      }
      if (drag.pointerId !== event.pointerId) return;
      const dx = local.x - drag.startX;
      const dy = local.y - drag.startY;
      if (dx * dx + dy * dy > 25) drag.moved = true;
      const now = performance.now();
      const dt = Math.max(8, now - drag.lastT) / 1000;
      drag.vx = drag.vx * 0.5 + ((local.x - drag.lastX) / dt) * 0.5;
      drag.vy = drag.vy * 0.5 + ((local.y - drag.lastY) / dt) * 0.5;
      drag.lastX = local.x;
      drag.lastY = local.y;
      drag.lastT = now;
      const dir = pointerRay(cam, local.x, local.y);
      const target = rayPlane(dir, drag.planePoint, drag.planeNormal);
      if (target) {
        drag.target[0] = clamp(target[0], -5.2, 5.2);
        drag.target[1] = clamp(target[1], FLOOR_Y, 3.4);
        drag.target[2] = clamp(target[2], -4.6, 3.6);
      }
    };

    const release = (event: PointerEvent) => {
      if (!drag || drag.pointerId !== event.pointerId) return;
      const active = drag;
      drag = null;
      delete stage.dataset.grabbing;
      const cloth = cloths[active.clothIndex];
      const { count, pos, prev } = cloth;
      const dt = 1 / 120;
      if (!active.moved && performance.now() - active.downT < 320) {
        cloth.gust = 0.45;
        for (let i = 0; i < count; i++) {
          const o = i * 3;
          const d = Math.hypot(pos[o] - active.planePoint[0], pos[o + 2] - active.planePoint[2]);
          const lift = Math.max(0, 1 - d / 1.9);
          const impulse = 0.12 + lift * 1.35;
          prev[o + 1] = pos[o + 1] - impulse * dt * 18;
          prev[o] = pos[o] - (lift * 0.28 + 0.05) * dt * 18;
        }
      } else {
        const vx = clamp(active.vx, -1400, 1400) / 1000;
        const vy = clamp(active.vy, -1400, 1400) / 1000;
        cloth.gust = 0.32 + Math.min(0.4, Math.hypot(vx, vy) * 0.2);
        for (let i = 0; i < count; i++) {
          const o = i * 3;
          const d = Math.hypot(pos[o] - active.planePoint[0], pos[o + 2] - active.planePoint[2]);
          const w = Math.max(0, 1 - d / 1.7);
          if (w <= 0) continue;
          prev[o] = pos[o] - vx * w * dt * 2.2;
          prev[o + 1] = pos[o + 1] - (vy * w * dt * 1.6 - 0.25 * w * dt);
          prev[o + 2] = pos[o + 2] - vy * 0.35 * w * dt * 2;
        }
      }
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointercancel", release);

    const resetCloths = (shuffle: boolean) => {
      drag = null;
      delete stage.dataset.grabbing;
      const order = cloths.map((_, i) => i);
      if (shuffle) {
        for (let i = order.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [order[i], order[j]] = [order[j], order[i]];
        }
      }
      const slotsNow = slotLayout(count, cam.aspect, heroMode);
      cloths.forEach((cloth, index) => {
        const slotIndex = shuffle ? order[index] : index;
        const targetSlot = slotsNow.slots[slotIndex];
        const yaw = shuffle ? (Math.random() - 0.5) * 0.7 : cloth.homeYaw;
        cloth.gust = shuffle ? 0.3 : 0.1;
        cloth.row = Math.floor(slotIndex / slotsNow.cols);
        placeCloth(cloth, targetSlot.x, targetSlot.z, yaw, shuffle ? 0.7 + Math.random() * 0.5 : 0.45, true);
      });
    };
    actionsRef.current = {
      reset: () => resetCloths(false),
      shuffle: () => resetCloths(true),
    };

    let raf = 0;
    let running = false;
    let onScreen = true;
    let lastT = performance.now();
    let simTime = 0;
    let frameMs = 16;
    let started = false;

    const render = () => {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.disable(gl.CULL_FACE);

      gl.depthMask(false);
      gl.useProgram(shadowProgram);
      gl.bindBuffer(gl.ARRAY_BUFFER, shadowBuf);
      gl.enableVertexAttribArray(shadowLoc);
      gl.vertexAttribPointer(shadowLoc, 2, gl.FLOAT, false, 0, 0);
      const drawShadow = (cx: number, cz: number, half: number, alpha: number) => {
        projectPoint(cam, cx - half, FLOOR_Y + 0.002, cz + half, bubblePos);
        const x0 = bubblePos[0];
        const y0 = bubblePos[1];
        projectPoint(cam, cx + half, FLOOR_Y + 0.002, cz - half, bubblePos);
        const x1 = bubblePos[0];
        const y1 = bubblePos[1];
        const l = Math.min(x0, x1) / cam.w;
        const r = Math.max(x0, x1) / cam.w;
        const t = Math.min(y0, y1) / cam.h;
        const b = Math.max(y0, y1) / cam.h;
        shadowQuad[0] = l * 2 - 1;
        shadowQuad[1] = 1 - t * 2;
        shadowQuad[2] = r * 2 - 1;
        shadowQuad[3] = 1 - t * 2;
        shadowQuad[4] = l * 2 - 1;
        shadowQuad[5] = 1 - b * 2;
        shadowQuad[6] = r * 2 - 1;
        shadowQuad[7] = 1 - t * 2;
        shadowQuad[8] = r * 2 - 1;
        shadowQuad[9] = 1 - b * 2;
        shadowQuad[10] = l * 2 - 1;
        shadowQuad[11] = 1 - b * 2;
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, shadowQuad);
        gl.uniform1f(uniforms.shadow.alpha, alpha);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      };
      for (const cloth of cloths) {
        const height = Math.max(0, cloth.centroid[1] - FLOOR_Y);
        const cx = cloth.centroid[0];
        const cz = cloth.centroid[2];
        drawShadow(
          cx - 0.22 - height * 0.22,
          cz - 0.18 - height * 0.16,
          cloth.spread * 1.42 + height * 0.35,
          clamp(0.46 + height * 0.14 - cloth.spread * 0.04, 0.18, 0.62),
        );
        drawShadow(
          cx - 0.04,
          cz - 0.03,
          cloth.spread * 1.04,
          clamp(0.74 - height * 0.3, 0.2, 0.74),
        );
      }
      gl.disableVertexAttribArray(shadowLoc);

      gl.useProgram(clothShadowProgram);
      gl.uniformMatrix4fv(uniforms.clothShadow.viewProj, false, cam.viewProj);
      gl.uniform1f(uniforms.clothShadow.floor, FLOOR_Y);
      gl.enableVertexAttribArray(clothShadowLoc.pos);
      gl.enableVertexAttribArray(clothShadowLoc.uv);
      for (const cloth of cloths) {
        gl.bindBuffer(gl.ARRAY_BUFFER, cloth.posBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, cloth.pos);
        gl.vertexAttribPointer(clothShadowLoc.pos, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, cloth.uvBuf);
        gl.vertexAttribPointer(clothShadowLoc.uv, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, cloth.idxBuf);
        gl.drawElements(gl.TRIANGLES, cloth.indices.length, gl.UNSIGNED_SHORT, 0);
      }
      gl.disableVertexAttribArray(clothShadowLoc.pos);
      gl.disableVertexAttribArray(clothShadowLoc.uv);
      gl.depthMask(true);

      gl.useProgram(clothProgram);
      gl.uniformMatrix4fv(uniforms.cloth.viewProj, false, cam.viewProj);
      gl.uniform3fv(uniforms.cloth.lightDir, lightDir);
      gl.uniform3fv(uniforms.cloth.camPos, cam.eye);
      gl.uniform3fv(uniforms.cloth.accent, accent);
      gl.uniform1i(uniforms.cloth.tex, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.enableVertexAttribArray(clothLoc.pos);
      gl.enableVertexAttribArray(clothLoc.normal);
      gl.enableVertexAttribArray(clothLoc.uv);
      for (const cloth of cloths) {
        if (cloth.tex) {
          gl.bindTexture(gl.TEXTURE_2D, cloth.tex);
          gl.uniform1f(uniforms.cloth.hasTex, 1);
        } else {
          gl.bindTexture(gl.TEXTURE_2D, null);
          gl.uniform1f(uniforms.cloth.hasTex, 0);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, cloth.posBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, cloth.pos);
        gl.vertexAttribPointer(clothLoc.pos, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, cloth.normBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, cloth.normals);
        gl.vertexAttribPointer(clothLoc.normal, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, cloth.uvBuf);
        gl.vertexAttribPointer(clothLoc.uv, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, cloth.idxBuf);
        gl.drawElements(gl.TRIANGLES, cloth.indices.length, gl.UNSIGNED_SHORT, 0);
      }
      gl.disableVertexAttribArray(clothLoc.pos);
      gl.disableVertexAttribArray(clothLoc.normal);
      gl.disableVertexAttribArray(clothLoc.uv);

      for (let i = 0; i < cloths.length && !heroMode; i++) {
        const el = bubbleRefs.current[i];
        if (!el) continue;
        const cloth = cloths[i];
        const below = cloth.row % 2 === 1;
        const midCol = cloth.cols >> 1;
        const anchorVertex = (below ? cloth.rows - 1 : 0) * cloth.cols + midCol;
        const ao = anchorVertex * 3;
        projectPoint(cam, cloth.pos[ao], cloth.pos[ao + 1], cloth.pos[ao + 2], bubblePos);
        const bob = Math.sin(simTime * 1.15 + cloth.seed * 2.0) * 7;
        const tilt = Math.sin(cloth.seed * 3.1) * 2.4 + Math.sin(simTime * 0.8 + cloth.seed * 4.0) * 1.3;
        const active = drag && drag.clothIndex === i;
        const halfW = Math.min(84, cam.w * 0.2);
        const x = clamp(bubblePos[0], halfW, Math.max(halfW, cam.w - halfW));
        const rawY = below ? bubblePos[1] + 10 + bob : bubblePos[1] - 12 + bob;
        const y = below
          ? clamp(rawY, 18, cam.h - 112)
          : clamp(rawY, 114, cam.h - 18);
        const translateY = below ? "0%" : "-100%";
        el.dataset.side = below ? "below" : "above";
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, ${translateY}) rotate(${(tilt + (active ? -3.5 : 0)).toFixed(2)}deg) scale(${active ? 1.07 : 1})`;
        el.style.zIndex = String(Math.round(200 - bubblePos[2] * 6));
        el.style.opacity = "1";
        el.dataset.active = active ? "true" : "false";
      }
      if (!started) {
        started = true;
        stage.dataset.live = "true";
        setLive(true);
      }
    };

    const step = (now: number) => {
      if (!running) return;
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
      lastT = now;
      frameMs = frameMs * 0.92 + rawDt * 1000 * 0.08;
      simTime += rawDt;
      const sub = rawDt / SUBSTEPS;
      for (let s = 0; s < SUBSTEPS; s++) {
        for (let ci = 0; ci < cloths.length; ci++) {
          const cloth = cloths[ci];
          const pin = drag && drag.clothIndex === ci ? drag.vertexIndex : -1;
          solveCloth(cloth, sub, simTime + s * sub, pin, pin >= 0 && drag ? drag.target : null);
        }
      }
      for (const cloth of cloths) {
        updateCentroid(cloth);
        computeNormals(cloth);
      }
      render();
      raf = requestAnimationFrame(step);
    };

    const start = () => {
      if (running || disposed || !onScreen || document.hidden) return;
      running = true;
      lastT = performance.now();
      raf = requestAnimationFrame(step);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const io = new IntersectionObserver(
      (entries) => {
        onScreen = entries[0]?.isIntersecting ?? true;
        if (onScreen) start();
        else stop();
      },
      { threshold: 0.04 },
    );
    io.observe(stage);
    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const onLost = (event: Event) => {
      event.preventDefault();
      stop();
      setFallback(true);
    };
    canvas.addEventListener("webglcontextlost", onLost);

    updateCentroid(cloths[0]);
    computeNormals(cloths[0]);
    render();
    start();

    return () => {
      disposed = true;
      stop();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", release);
      canvas.removeEventListener("pointercancel", release);
      resizeObserver.disconnect();
      actionsRef.current = null;
      delete stage.dataset.grabbing;
      for (const cloth of cloths) {
        if (cloth.tex) gl.deleteTexture(cloth.tex);
        gl.deleteBuffer(cloth.posBuf);
        gl.deleteBuffer(cloth.normBuf);
        gl.deleteBuffer(cloth.uvBuf);
        gl.deleteBuffer(cloth.idxBuf);
      }
      gl.deleteBuffer(shadowBuf);
      gl.deleteProgram(clothProgram);
      gl.deleteProgram(shadowProgram);
      gl.deleteProgram(clothShadowProgram);
    };
  }, [reduce, visibleCards, heroMode]);

  if (visibleCards.length === 0) return null;

  const stageNode = (
    <div
      ref={stageRef}
      className={cx(styles.wallStage, heroMode ? styles.heroClothStage : null, isStatic && styles.wallStatic)}
    >
      {isStatic ? (
        <div className={styles.wallFallback}>
          {visibleCards.map((card, index) => {
            const review = DEMO_REVIEWS[index % DEMO_REVIEWS.length];
            return (
              <figure key={card.id} className={styles.wallFallbackCard}>
                <div className={styles.wallFallbackThumb}>
                  <img src={card.image} alt={card.title} loading={heroMode ? "eager" : "lazy"} decoding="async" />
                </div>
                {heroMode ? null : (
                  <figcaption>
                    <span className={styles.wallStarRow} aria-hidden="true">
                      ★★★★★
                    </span>
                    <p className={styles.wallBubbleQuote}>{review.quote}</p>
                    <span className={styles.wallBubbleWho}>
                      {review.name}, {review.role}
                    </span>
                  </figcaption>
                )}
              </figure>
            );
          })}
        </div>
      ) : (
        <>
          <canvas
            ref={canvasRef}
            className={styles.wallCanvas}
            role="img"
            aria-label={
              heroMode
                ? "Thumbnails lying around like pieces of cloth. Grab one and let it fall."
                : "Thumbnails lying like pieces of cloth. Grab one and let it fall."
            }
          />
          {live && !heroMode ? (
            <div className={styles.wallBubbles} aria-hidden="true">
              {visibleCards.map((card, index) => {
                const review = DEMO_REVIEWS[index % DEMO_REVIEWS.length];
                return (
                  <div
                    key={card.id}
                    ref={(el) => {
                      bubbleRefs.current[index] = el;
                    }}
                    className={styles.wallBubble}
                    data-active="false"
                  >
                    <span className={styles.wallStarRow}>★★★★★</span>
                    <p className={styles.wallBubbleQuote}>{review.quote}</p>
                    <span className={styles.wallBubbleWho}>
                      {review.name}, {review.role}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : null}
          <ul className="sr-only">
            {visibleCards.map((card, index) => {
              const review = DEMO_REVIEWS[index % DEMO_REVIEWS.length];
              return (
                <li key={card.id}>
                  {card.title}
                  {heroMode ? "" : `: ${review.quote} ${review.name}, ${review.role}`}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );

  if (heroMode) return stageNode;

  return (
    <section id="wall" className={styles.wallSection} aria-labelledby="wall-title">
      <div className={styles.sectionInner}>
        <div className={styles.sectionHead}>
          <div>
            <p className={styles.sectionEyebrow}>
              <span className={styles.sectionNo}>06</span>
              Client notes
            </p>
            <h2 id="wall-title" className={styles.sectionTitle}>
              Grab a piece.
              <span className={styles.sectionTitleMuted}>Read the note.</span>
            </h2>
          </div>
          <p className={styles.sectionNote}>
            <Hand size={15} aria-hidden="true" />
            Drag. Toss. Read.
          </p>
        </div>

        {stageNode}

        <div className={styles.wallFoot}>
          <p className={styles.wallHint}>
            <Hand size={15} aria-hidden="true" />
            Pick one up, drag it, let it fall. Tap to toss.
          </p>
          {!isStatic ? (
            <div className={styles.wallActions}>
              <button
                type="button"
                className={cx(styles.btn, styles.btnGlass, styles.wallBtn)}
                onClick={() => actionsRef.current?.shuffle()}
              >
                <Shuffle size={15} aria-hidden="true" />
                Shuffle
              </button>
              <button
                type="button"
                className={cx(styles.btn, styles.btnGlass, styles.wallBtn)}
                onClick={() => actionsRef.current?.reset()}
              >
                <RotateCcw size={15} aria-hidden="true" />
                Reset
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function useReducedMotionSafe() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduce(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduce;
}
