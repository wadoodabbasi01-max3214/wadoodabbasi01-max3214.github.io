"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { pointerState, scrollState } from "@/lib/scroll";

type Vec3 = [number, number, number];

type CardSpec = {
  pos: Vec3;
  rot: Vec3;
  scale: number;
  img: number;
  bob: number;
  orbit?: { radiusX: number; radiusY: number; phase: number; drift: number };
};

const ORANGE = "#ff5b1f";
const VIOLET = "#6f5bff";

function makeRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildWorld(pool: number, narrow: boolean): CardSpec[] {
  const rand = makeRng(20261225);
  const cards: CardSpec[] = [];
  let cursor = 0;
  const nextImg = () => {
    cursor += 7;
    return cursor % Math.max(1, pool);
  };
  const jitter = (amount: number) => (rand() - 0.5) * 2 * amount;

  // 0 — hero halo: cards on an ellipse in front of the camera
  const ringCount = narrow ? 14 : 24;
  for (let i = 0; i < ringCount; i += 1) {
    const a = (i / ringCount) * Math.PI * 2 + jitter(0.1);
    const rx = narrow ? 2.55 + rand() * 0.9 : 5.5 + rand() * 1.9;
    const ry = narrow ? 4.3 + rand() * 1.2 : 3.1 + rand() * 1.5;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry + 0.15;
    const z = -1.5 + rand() * 6;
    cards.push({
      pos: [x, y, z],
      rot: [jitter(0.08), -x * (narrow ? 0.1 : 0.045) + jitter(0.12), jitter(0.16)],
      scale: narrow ? 1.12 + rand() * 0.3 : 1.8 + rand() * 0.6,
      img: nextImg(),
      bob: rand() * 6.28,
    });
  }

  // 1 — tunnel walls while flying to the reveals
  const wallCount = narrow ? 14 : 22;
  for (let i = 0; i < wallCount; i += 1) {
    const side = i % 2 === 0 ? 1 : -1;
    const z = -9 - Math.floor(i / 2) * (narrow ? 3.4 : 2.3) + jitter(0.5);
    const x = side * (narrow ? 2.4 + rand() * 0.5 : 6.0 + rand() * 1.2);
    const y = jitter(narrow ? 2.2 : 1.7) + (Math.floor(i / 2) % 2 === 0 ? 0.7 : -0.5);
    cards.push({
      pos: [x, y, z],
      rot: [jitter(0.1), side > 0 ? -0.62 : 0.62, jitter(0.2)],
      scale: narrow ? 1.3 + rand() * 0.3 : 1.75 + rand() * 0.4,
      img: nextImg(),
      bob: rand() * 6.28,
    });
  }

  // 2 — gallery wall at the end of the portfolio flight
  const cols = narrow ? 5 : 10;
  const rows = narrow ? 6 : 5;
  const gapX = narrow ? 1.55 : 2.2;
  const gapY = narrow ? 1.25 : 1.5;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x = (c - (cols - 1) / 2) * gapX;
      const y = (r - (rows - 1) / 2) * gapY + 0.1;
      const z = -46 + Math.abs(x) * 0.42 + jitter(0.35);
      cards.push({
        pos: [x, y, z],
        rot: [jitter(0.04), -x * 0.035, jitter(0.03)],
        scale: narrow ? 1.18 : 1.72,
        img: nextImg(),
        bob: rand() * 6.28,
      });
    }
  }

  // 3 — process pillars
  for (let i = 0; i < (narrow ? 6 : 8); i += 1) {
    const side = i % 2 === 0 ? 1 : -1;
    const n = Math.floor(i / 2);
    cards.push({
      pos: [side * (narrow ? 2.3 : 3.4), (n - 1.5) * 1.55, -49 - n * 2.4],
      rot: [0.05 * side, side > 0 ? -0.9 : 0.9, jitter(0.12)],
      scale: narrow ? 1.2 : 1.65,
      img: nextImg(),
      bob: rand() * 6.28,
    });
  }

  // 4 — proof corridor
  for (let i = 0; i < (narrow ? 6 : 10); i += 1) {
    const side = i % 2 === 0 ? 1 : -1;
    const n = Math.floor(i / 2);
    cards.push({
      pos: [side * (narrow ? 2.5 : 4.1), (n % 2 === 0 ? 1 : -1) * (narrow ? 1.9 : 1.2), -61 - n * 2.9],
      rot: [jitter(0.1), side > 0 ? -0.7 : 0.7, jitter(0.18)],
      scale: narrow ? 1.25 : 1.6,
      img: nextImg(),
      bob: rand() * 6.28,
    });
  }

  // 5 — cloud of cards around the "why" zone
  const cloud = narrow ? 10 : 16;
  for (let i = 0; i < cloud; i += 1) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const radius = narrow ? 3.2 + rand() * 1.4 : 4.6 + rand() * 2.4;
    const x = Math.sin(phi) * Math.cos(theta) * radius;
    const y = Math.cos(phi) * radius * 0.75;
    const z = -79 + Math.sin(phi) * Math.sin(theta) * radius * 1.4;
    cards.push({
      pos: [x, y, z],
      rot: [jitter(0.2), -x * 0.08, jitter(0.25)],
      scale: narrow ? 1.05 : 1.45,
      img: nextImg(),
      bob: rand() * 6.28,
    });
  }

  // 6 — closing ring around the forge sun
  const closing = narrow ? 8 : 12;
  for (let i = 0; i < closing; i += 1) {
    const a = (i / closing) * Math.PI * 2 + jitter(0.15);
    const rx = narrow ? 3.1 + rand() * 0.8 : 5.4 + rand() * 2.1;
    const ry = narrow ? 3.6 + rand() * 0.9 : 2.7 + rand() * 1.6;
    cards.push({
      pos: [Math.cos(a) * rx, Math.sin(a) * ry, -97.5 + rand() * 4],
      rot: [jitter(0.1), -Math.cos(a) * 0.32, Math.sin(a) * 0.2],
      scale: narrow ? 1.15 + rand() * 0.25 : 1.65 + rand() * 0.45,
      img: nextImg(),
      bob: rand() * 6.28,
    });
  }

  return cards;
}

function rasterize(url: string, onDone: (tex: THREE.Texture | null) => void) {
  const img = new Image();
  img.decoding = "async";
  img.onload = () => {
    try {
      const w = 512;
      const h = 288;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        onDone(null);
        return;
      }
      ctx.fillStyle = "#121218";
      ctx.fillRect(0, 0, w, h);
      const iw = img.naturalWidth || 1280;
      const ih = img.naturalHeight || 720;
      const scale = Math.max(w / iw, h / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      onDone(tex);
    } catch {
      onDone(null);
    }
  };
  img.onerror = () => onDone(null);
  img.src = url;
}

function useCardTextures(urls: string[]) {
  const [textures, setTextures] = useState<(THREE.Texture | null)[]>(() => urls.map(() => null));

  useEffect(() => {
    let cancelled = false;
    const made: THREE.Texture[] = [];
    let timer = 0;
    let pending = false;
    const bump = () => {
      if (pending) return;
      pending = true;
      timer = window.setTimeout(() => {
        pending = false;
        setTextures((prev) => prev.slice());
      }, 120);
    };

    urls.forEach((url, index) => {
      rasterize(url, (tex) => {
        if (cancelled) {
          tex?.dispose();
          return;
        }
        if (tex) made.push(tex);
        setTextures((prev) => {
          if (prev[index] === tex) return prev;
          const next = prev.slice();
          next[index] = tex;
          return next;
        });
        bump();
      });
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      made.forEach((tex) => tex.dispose());
    };
  }, [urls]);

  return textures;
}

function Card({ spec, texture, reduce }: { spec: CardSpec; texture: THREE.Texture | null; reduce: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        toneMapped: false,
        depthWrite: false,
      }),
    [],
  );

  useEffect(() => {
    material.map = texture;
    material.needsUpdate = true;
  }, [material, texture]);

  useEffect(
    () => () => {
      material.dispose();
    },
    [material],
  );

  useFrame((state, delta) => {
    const mesh = ref.current;
    if (!mesh) return;
    const step = Math.min(delta, 0.05);
    material.opacity = THREE.MathUtils.damp(material.opacity, texture ? 1 : 0, 3.2, step);
    if (!reduce) {
      const t = state.clock.elapsedTime;
      mesh.position.y = spec.pos[1] + Math.sin(t * 0.5 + spec.bob) * 0.13;
      mesh.rotation.z = spec.rot[2] + Math.sin(t * 0.36 + spec.bob * 1.7) * 0.04;
    }
  });

  return (
    <mesh ref={ref} position={spec.pos} rotation={spec.rot} scale={spec.scale} material={material} frustumCulled={false}>
      <planeGeometry args={[1.78, 1]} />
    </mesh>
  );
}

function makeGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, "rgba(255,255,255,0.95)");
    grad.addColorStop(0.22, "rgba(255,255,255,0.5)");
    grad.addColorStop(0.5, "rgba(255,255,255,0.16)");
    grad.addColorStop(0.78, "rgba(255,255,255,0.04)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const GLOWS: { pos: Vec3; scale: number; color: string; opacity: number }[] = [
  { pos: [0, 0.1, -3.5], scale: 15, color: ORANGE, opacity: 0.42 },
  { pos: [-6.5, 3, -12], scale: 13, color: VIOLET, opacity: 0.34 },
  { pos: [6.5, -3.5, -16], scale: 12, color: ORANGE, opacity: 0.24 },
  { pos: [0, 0.2, -50], scale: 32, color: ORANGE, opacity: 0.4 },
  { pos: [-7, -3, -57], scale: 18, color: VIOLET, opacity: 0.45 },
  { pos: [0, 0, -70], scale: 26, color: ORANGE, opacity: 0.36 },
  { pos: [6, 2.5, -82], scale: 20, color: VIOLET, opacity: 0.5 },
  { pos: [0, 0.5, -102], scale: 34, color: ORANGE, opacity: 0.52 },
  { pos: [0, 0.5, -101], scale: 14, color: "#ffd9a8", opacity: 0.6 },
];

function Glow({ pos, scale, color, opacity, reduce }: { pos: Vec3; scale: number; color: string; opacity: number; reduce: boolean }) {
  const material = useMemo(() => {
    const tex = makeGlowTexture();
    return new THREE.SpriteMaterial({
      map: tex,
      color: new THREE.Color(color),
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
  }, [color, opacity]);

  useEffect(
    () => () => {
      material.map?.dispose();
      material.dispose();
    },
    [material],
  );

  useFrame((state) => {
    if (reduce) return;
    const pulse = 1 + Math.sin(state.clock.elapsedTime * 0.7 + pos[2]) * 0.06;
    material.opacity = opacity * pulse;
  });

  return <sprite position={pos} scale={[scale, scale, 1]} material={material} />;
}

function Dust({ count, reduce }: { count: number; reduce: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const rand = makeRng(99);
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      arr[i * 3] = (rand() - 0.5) * 34;
      arr[i * 3 + 1] = (rand() - 0.5) * 20;
      arr[i * 3 + 2] = 10 - rand() * 120;
    }
    return arr;
  }, [count]);

  useFrame((state) => {
    if (!ref.current || reduce) return;
    const t = state.clock.elapsedTime;
    ref.current.position.x = Math.sin(t * 0.08) * 1.2;
    ref.current.position.y = Math.cos(t * 0.06) * 0.6;
  });

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.07}
        sizeAttenuation
        color="#ffc49a"
        transparent
        opacity={0.6}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}

const KEYS: { p: Vec3; l: Vec3; roll: number }[] = [
  { p: [0, 0.15, 10.6], l: [0, 0, 0], roll: 0 },
  { p: [0, 0.05, -1.2], l: [0, 0, -13], roll: 0 },
  { p: [0.8, 0.25, -28.5], l: [0, 0, -46], roll: -0.035 },
  { p: [-1.5, 0.8, -42.5], l: [0.5, 0, -56], roll: 0.075 },
  { p: [1.1, -0.3, -57.5], l: [0, 0, -72], roll: -0.055 },
  { p: [0, 0.55, -73], l: [0, 0, -85], roll: 0.04 },
  { p: [0, 0.1, -89.5], l: [0, 0, -102], roll: 0 },
];

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function Rig({ reduce }: { reduce: boolean }) {
  const { camera, size } = useThree();
  const k = useRef(0);
  const look = useRef(new THREE.Vector3(0, 0, 0));
  const targetPos = useMemo(() => new THREE.Vector3(0, 0.15, 10.6), []);
  const targetLook = useMemo(() => new THREE.Vector3(), []);
  const fovRef = useRef(0);

  useFrame((state, delta) => {
    const step = Math.min(delta, 0.05);
    const narrow = size.width < 760;
    const fov = narrow ? 60 : 42;
    if (fovRef.current !== fov && camera instanceof THREE.PerspectiveCamera) {
      fovRef.current = fov;
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    const zones = Math.max(1, scrollState.zones);
    const maxKey = Math.min(KEYS.length - 1, zones - 1);
    const raw = THREE.MathUtils.clamp(scrollState.zone + (scrollState.zoneT - 0.5), 0, maxKey);
    k.current = reduce ? raw : THREE.MathUtils.damp(k.current, raw, 4.2, step);

    const i0 = Math.min(KEYS.length - 1, Math.floor(k.current));
    const i1 = Math.min(KEYS.length - 1, i0 + 1);
    const f = k.current - i0;
    const e = f * f * (3 - 2 * f);
    const a = KEYS[i0];
    const b = KEYS[i1];

    targetPos.set(lerp(a.p[0], b.p[0], e), lerp(a.p[1], b.p[1], e), lerp(a.p[2], b.p[2], e));
    targetLook.set(lerp(a.l[0], b.l[0], e), lerp(a.l[1], b.l[1], e), lerp(a.l[2], b.l[2], e));

    const px = reduce ? 0 : THREE.MathUtils.clamp(pointerState.nx + pointerState.biasX, -1.4, 1.4);
    const py = reduce ? 0 : THREE.MathUtils.clamp(pointerState.ny + pointerState.biasY, -1.2, 1.2);
    targetPos.x += px * (narrow ? 0.22 : 0.95);
    targetPos.y += py * (narrow ? 0.14 : 0.55);
    if (!reduce) {
      targetPos.y += Math.sin(state.clock.elapsedTime * 0.45) * 0.12;
      targetLook.x += px * 0.35;
      targetLook.y += py * 0.2;
    }

    camera.position.lerp(targetPos, reduce ? 1 : 1 - Math.exp(-step * 3.4));
    look.current.lerp(targetLook, reduce ? 1 : 1 - Math.exp(-step * 4.2));
    camera.lookAt(look.current);
    camera.rotation.z = lerp(a.roll, b.roll, e) + (reduce ? 0 : px * 0.022);
  });

  return null;
}

function World({ images }: { images: string[] }) {
  const reduce = useMemo(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );
  const [narrow, setNarrow] = useState(() => (typeof window !== "undefined" ? window.innerWidth < 760 : false));

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 759px)");
    const onChange = () => setNarrow(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const cards = useMemo(() => buildWorld(images.length, narrow), [images.length, narrow]);
  const textures = useCardTextures(images);
  const ringRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!ringRef.current || reduce) return;
    const t = state.clock.elapsedTime;
    ringRef.current.rotation.z = Math.sin(t * 0.12) * 0.03;
  });

  return (
    <>
      <fog attach="fog" args={["#07070a", 14, 52]} />
      <Rig reduce={reduce} />
      <Dust count={narrow ? 320 : 820} reduce={reduce} />
      <group ref={ringRef}>
        {cards.map((spec, i) => (
          <Card key={i} spec={spec} texture={textures[spec.img] ?? null} reduce={reduce} />
        ))}
      </group>
      {GLOWS.map((glow, i) => (
        <Glow key={i} {...glow} reduce={reduce} />
      ))}
    </>
  );
}

export default function ForgeScene({ images }: { images: string[] }) {
  const unique = useMemo(() => Array.from(new Set(images.filter(Boolean))).slice(0, 54), [images]);
  return (
    <div className="forgeScene" aria-hidden="true">
      <Canvas
        dpr={[1, 1.6]}
        camera={{ fov: 42, near: 0.1, far: 170, position: [0, 0.15, 10.6] }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <World images={unique} />
      </Canvas>
    </div>
  );
}
