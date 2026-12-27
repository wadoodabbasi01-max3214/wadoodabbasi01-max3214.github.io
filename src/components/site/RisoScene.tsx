"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { pointerState, scrollState } from "@/lib/scroll";

type Vec3 = [number, number, number];

type Pose = {
  p: Vec3;
  l: Vec3;
  fov: number;
  bg: string;
  roll: number;
};

const LIME = "#d6ff5a";
const CHROME = "#e9edf6";
const DEEP = "#05060a";

/* One pose per zone boundary: KEYS[i] is the start of zone i, KEYS[i+1] its end. */
const KEYS: Pose[] = [
  { p: [0.15, 0.3, 10.9], l: [2.3, 0.2, 0], fov: 38, bg: "#05060a", roll: 0 },
  { p: [0.55, 0.25, 6.1], l: [2.1, 0.15, 0], fov: 40, bg: "#05060a", roll: 0.02 },
  { p: [0.0, 0.3, -7.2], l: [0, 0.1, -13.5], fov: 42, bg: "#060812", roll: -0.02 },
  { p: [0.2, 0.25, -22.5], l: [0, 0.1, -31.5], fov: 40, bg: "#05070d", roll: 0.015 },
  { p: [0.0, 0.2, -59.8], l: [0, 0.2, -74], fov: 46, bg: "#05060b", roll: 0.03 },
  { p: [0.0, 0.35, -68.5], l: [0, 0.2, -74], fov: 42, bg: "#060710", roll: 0 },
  { p: [0.0, 0.4, -82.5], l: [0, 0.3, -89.5], fov: 42, bg: "#07090f", roll: 0 },
  { p: [0.0, 0.2, -96.5], l: [0, 0.3, -108], fov: 38, bg: "#030408", roll: 0 },
];

const KEY_COLORS = KEYS.map((k) => new THREE.Color(k.bg));

let liteMode = false;

function detectHardware() {
  if (typeof document === "undefined") return true;
  try {
    const probe = document.createElement("canvas");
    const ctx = probe.getContext("webgl2") || probe.getContext("webgl");
    if (!ctx) return false;
    const ext = ctx.getExtension("WEBGL_debug_renderer_info");
    const name = ext ? String(ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "";
    ctx.getExtension("WEBGL_lose_context")?.loseContext();
    return !/swiftshader|llvmpipe|software|basic render/i.test(name);
  } catch {
    return false;
  }
}

function ChromeMat({ roughness = 0.13, env = 1.35, dark = false }: { roughness?: number; env?: number; dark?: boolean }) {
  const lite = liteMode;
  if (lite) {
    return <meshStandardMaterial color={dark ? "#20283a" : "#aeb7cb"} metalness={0.5} roughness={dark ? 0.34 : 0.26} />;
  }
  return <meshPhysicalMaterial color={CHROME} metalness={1} roughness={roughness} envMapIntensity={env} />;
}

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

type CardSpec = { pos: Vec3; rot: Vec3; scale: number; img: number };

type World = {
  heroRing: CardSpec[];
  heroX: number;
  revealArc: CardSpec[];
  wall: CardSpec[];
  tunnel: CardSpec[];
  proofRing: CardSpec[];
  whyRing: CardSpec[];
  closingRing: CardSpec[];
};

function buildWorld(pool: number, narrow: boolean, lite: boolean): World {
  const safePool = Math.max(1, pool);
  let cursor = 0;
  const nextImg = () => {
    cursor += 7;
    return cursor % safePool;
  };
  const rand = makeRng(9142);

  const heroRing: CardSpec[] = [];
  const heroCount = lite ? 12 : narrow ? 14 : 22;
  for (let i = 0; i < heroCount; i += 1) {
    const a = (i / heroCount) * Math.PI * 2;
    const rx = narrow ? 3.5 : 4.9;
    const ry = narrow ? 2.5 : 3.05;
    heroRing.push({
      pos: [Math.sin(a) * rx, Math.cos(a) * ry, -0.5 + Math.cos(a) * 0.9],
      rot: [0, -Math.sin(a) * 0.5, Math.sin(a) * 0.42],
      scale: narrow ? 0.62 : 0.84,
      img: nextImg(),
    });
  }

  const revealArc: CardSpec[] = [];
  for (let i = 0; i < (lite ? 5 : 9); i += 1) {
    const x = -6 + i * 1.5;
    revealArc.push({
      pos: [x, 0.4 + Math.sin(i * 1.3) * 1.7, -17 - i * 0.25],
      rot: [0, (x / 6) * 0.45, (rand() - 0.5) * 0.25],
      scale: 0.86,
      img: nextImg(),
    });
  }

  const wall: CardSpec[] = [];
  const wallCols = lite ? [-7.5, -4.3, 4.3, 7.5] : [-7.5, -5.9, -4.3, -2.7, 2.7, 4.3, 5.9, 7.5];
  const wallRows = lite ? [-3.7, 0, 3.7] : [-3.7, -1.85, 0, 1.85, 3.7];
  wallCols.forEach((x) => {
    wallRows.forEach((y, r) => {
      wall.push({
        pos: [x, y + 0.15, -31.5 - Math.abs(x) * 0.32],
        rot: [0, -(x / 7.5) * 0.28, 0],
        scale: 0.82,
        img: nextImg() + (r % 2),
      });
    });
  });

  const tunnel: CardSpec[] = [];
  const tunnelCount = lite ? 8 : 18;
  for (let i = 0; i < tunnelCount; i += 1) {
    const a = i * 2.35 + 0.4;
    const r = 5.0 + (rand() - 0.5) * 0.5;
    tunnel.push({
      pos: [Math.sin(a) * r, 0.1 + Math.cos(a) * r, -39 - (i / tunnelCount) * 17],
      rot: [0, -Math.sin(a) * 0.35, -Math.sin(a) * 0.25],
      scale: 0.86,
      img: nextImg(),
    });
  }

  const proofRing: CardSpec[] = [];
  const proofCount = lite ? 8 : narrow ? 12 : 16;
  for (let i = 0; i < proofCount; i += 1) {
    const a = (i / proofCount) * Math.PI * 2;
    proofRing.push({
      pos: [Math.sin(a) * 5.4, 0.2 + Math.cos(a) * 3.5, -74.6 + Math.cos(a) * 0.8],
      rot: [0, -Math.sin(a) * 0.45, Math.sin(a) * 0.3],
      scale: narrow ? 0.66 : 0.82,
      img: nextImg(),
    });
  }

  const whyRing: CardSpec[] = [];
  const whyCount = lite ? 6 : narrow ? 9 : 12;
  for (let i = 0; i < whyCount; i += 1) {
    const a = (i / whyCount) * Math.PI * 2;
    whyRing.push({
      pos: [Math.sin(a) * 4.3, 0.6 + Math.cos(a) * 1.5, -89.5 + Math.cos(a) * 2.7],
      rot: [0, Math.sin(a) * 0.5, Math.sin(a) * 0.3],
      scale: 0.76,
      img: nextImg(),
    });
  }

  const closingRing: CardSpec[] = [];
  const closingCount = lite ? 12 : narrow ? 14 : 24;
  for (let i = 0; i < closingCount; i += 1) {
    const a = (i / closingCount) * Math.PI * 2;
    const rx = narrow ? 5.4 : 8.2;
    const ry = narrow ? 3.8 : 5.3;
    closingRing.push({
      pos: [Math.sin(a) * rx, 0.5 + Math.cos(a) * ry, -108.8 + Math.cos(a) * 1.5],
      rot: [0, -Math.sin(a) * 0.5, Math.sin(a) * 0.38],
      scale: narrow ? 0.68 : 0.95,
      img: nextImg(),
    });
  }

  return { heroRing, heroX: narrow ? 0.5 : 2.35, revealArc, wall, tunnel, proofRing, whyRing, closingRing };
}

function rasterize(url: string, onDone: (tex: THREE.Texture | null) => void) {
  const img = new Image();
  img.decoding = "async";
  img.onload = () => {
    try {
      const W = 512;
      const H = 288;
      const M = 6;
      const R = 18;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        onDone(null);
        return;
      }
      ctx.fillStyle = "#0b0e17";
      ctx.fillRect(0, 0, W, H);
      const iw = img.naturalWidth || 1280;
      const ih = img.naturalHeight || 720;
      const scale = Math.max((W - M * 2) / iw, (H - M * 2) / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const rounded = typeof ctx.roundRect === "function";
      ctx.save();
      ctx.beginPath();
      if (rounded) ctx.roundRect(M, M, W - M * 2, H - M * 2, R);
      else ctx.rect(M, M, W - M * 2, H - M * 2);
      ctx.clip();
      ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
      ctx.restore();
      ctx.beginPath();
      if (rounded) ctx.roundRect(M + 1.5, M + 1.5, W - M * 2 - 3, H - M * 2 - 3, R - 1);
      else ctx.rect(M + 1.5, M + 1.5, W - M * 2 - 3, H - M * 2 - 3);
      ctx.strokeStyle = "rgba(255,255,255,0.26)";
      ctx.lineWidth = 3;
      ctx.stroke();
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
      });
    });
    return () => {
      cancelled = true;
      made.forEach((tex) => tex.dispose());
    };
  }, [urls]);

  return textures;
}

function Card({ spec, texture }: { spec: CardSpec; texture: THREE.Texture | null }) {
  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: texture ? "#ffffff" : "#151a28",
        map: texture,
      }),
    [texture],
  );

  useEffect(
    () => () => {
      material.dispose();
    },
    [material],
  );

  return (
    <mesh position={spec.pos} rotation={spec.rot} scale={spec.scale} material={material}>
      <planeGeometry args={[1.6, 0.9]} />
    </mesh>
  );
}

function ChromeTorus({
  position,
  rotation,
  radius,
  tube,
  segments = 48,
}: {
  position: Vec3;
  rotation?: Vec3;
  radius: number;
  tube: number;
  segments?: number;
}) {
  return (
    <mesh position={position} rotation={rotation}>
      <torusGeometry args={[radius, tube, segments, 180]} />
      <ChromeMat roughness={0.13} env={1.35} />
    </mesh>
  );
}

function LimeTorus({
  position,
  rotation,
  radius,
  tube = 0.024,
}: {
  position: Vec3;
  rotation?: Vec3;
  radius: number;
  tube?: number;
}) {
  return (
    <mesh position={position} rotation={rotation}>
      <torusGeometry args={[radius, tube, 12, 180]} />
      <meshBasicMaterial color={LIME} toneMapped={false} />
    </mesh>
  );
}

function HeroStation({
  world,
  textures,
  reduce,
}: {
  world: World;
  textures: (THREE.Texture | null)[];
  reduce: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (reduce) return;
    const t = state.clock.elapsedTime;
    if (group.current) {
      group.current.position.y = (world.heroX > 1 ? 0.25 : -0.35) + Math.sin(t * 0.5) * 0.07;
    }
    if (ring.current) ring.current.rotation.z = t * 0.035;
  });

  return (
    <group ref={group} position={[world.heroX, world.heroX > 1 ? 0.25 : -0.35, 0]}>
      <group rotation={[0.16, -0.34, 0.06]}>
        <ChromeTorus position={[0, 0, 0]} radius={3.0} tube={0.21} />
        <LimeTorus position={[0, 0, 0.02]} radius={2.72} tube={0.02} />
        <ChromeTorus position={[0, 0, -0.1]} radius={3.55} tube={0.045} />
      </group>
      <group ref={ring}>
        {world.heroRing.map((card, i) => (
          <Card key={i} spec={card} texture={textures[card.img] ?? null} />
        ))}
      </group>
      <mesh position={[world.heroX > 1 ? -3.7 : -2.4, 2.5, -2.6]}>
        <sphereGeometry args={[0.52, 48, 32]} />
        <ChromeMat roughness={0.1} env={1.5} />
      </mesh>
      <mesh position={[world.heroX > 1 ? 3.0 : 2.3, -2.3, -2.0]}>
        <sphereGeometry args={[0.34, 40, 28]} />
        <ChromeMat roughness={0.12} env={1.5} />
      </mesh>
      <mesh position={[world.heroX > 1 ? -2.1 : -1.6, -2.0, -1.4]}>
        <sphereGeometry args={[0.09, 24, 18]} />
        <meshBasicMaterial color={LIME} toneMapped={false} />
      </mesh>
    </group>
  );
}

function SpinGroup({ speed, reduce, children }: { speed: number; reduce: boolean; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (reduce || !ref.current) return;
    ref.current.rotation.z += Math.min(delta, 0.05) * speed;
  });
  return <group ref={ref}>{children}</group>;
}

function Bob({
  amp,
  speed,
  phase,
  reduce,
  position,
  children,
}: {
  amp: number;
  speed: number;
  phase: number;
  reduce: boolean;
  position: Vec3;
  children: React.ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (reduce || !ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.position.y = position[1] + Math.sin(t * speed + phase) * amp;
  });
  return (
    <group ref={ref} position={position}>
      {children}
    </group>
  );
}

function ZoneGate({ zone, children }: { zone: number; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!ref.current) return;
    const z = scrollState.zone;
    const t = scrollState.zoneT;
    const entering = z === zone - 1 && t > 0.9;
    const leaving = z === zone + 1 && t < 0.12;
    ref.current.visible = (z >= zone && !leaving) || entering;
  });
  return <group ref={ref}>{children}</group>;
}

function World({
  world,
  textures,
  reduce,
  lite,
}: {
  world: World;
  textures: (THREE.Texture | null)[];
  reduce: boolean;
  lite: boolean;
}) {
  const stars = useMemo(() => {
    const rand = makeRng(3311);
    const count = 700;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      arr[i * 3] = (rand() - 0.5) * 90;
      arr[i * 3 + 1] = (rand() - 0.5) * 50;
      arr[i * 3 + 2] = -70 - rand() * 70;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return geo;
  }, []);

  useEffect(() => () => stars.dispose(), [stars]);

  return (
    <>
      <ambientLight intensity={lite ? 0.9 : 0.45} />
      <directionalLight position={[6, 12, 8]} intensity={lite ? 2.4 : 1.5} color="#eef2ff" />
      {lite ? <directionalLight position={[-8, 4, 6]} intensity={1.5} color="#8a6bff" /> : null}
      {lite ? null : <pointLight position={[2.4, 0.6, 3.2]} intensity={40} distance={20} color="#c9ff3f" />}
      {lite ? null : <pointLight position={[-5.5, 1.5, -10]} intensity={55} distance={24} color="#8a6bff" />}
      {lite ? null : <pointLight position={[0, 2, -86]} intensity={70} distance={30} color="#c9ff3f" />}

      {lite ? null : (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.5, -52]}>
          <planeGeometry args={[110, 170]} />
          <meshStandardMaterial color="#0a0d16" metalness={0.9} roughness={0.42} envMapIntensity={0.35} />
        </mesh>
      )}

      <ZoneGate zone={0}>
        <HeroStation world={world} textures={textures} reduce={reduce} />
      </ZoneGate>

      {/* reveals — two chrome monoliths with lime edges */}
      <ZoneGate zone={1}>
        <group position={[0, 0, 0]}>
          {[-1, 1].map((side) => (
            <group key={side} position={[side * 4.9, 0.6, -13.6]} rotation={[0, side * -0.42, side * 0.04]}>
              <mesh>
                <boxGeometry args={[1.05, 10, 1.0]} />
                <ChromeMat roughness={0.16} env={1.25} dark />
              </mesh>
              <mesh position={[side * -0.56, 0, 0.2]}>
                <boxGeometry args={[0.04, 8.2, 0.04]} />
                <meshBasicMaterial color={LIME} toneMapped={false} />
              </mesh>
            </group>
          ))}
          {world.revealArc.map((card, i) => (
            <Card key={i} spec={card} texture={textures[card.img] ?? null} />
          ))}
        </group>
      </ZoneGate>

      {/* work — curved wall of thumbnails with a dark aisle through the middle */}
      <ZoneGate zone={2}>
        {world.wall.map((card, i) => (
          <Card key={i} spec={card} texture={textures[card.img] ?? null} />
        ))}
        <mesh position={[0, 4.7, -33.2]}>
          <boxGeometry args={[17, 0.03, 0.03]} />
          <meshBasicMaterial color={LIME} toneMapped={false} />
        </mesh>
      </ZoneGate>

      {/* process — a tunnel of five chrome arches the camera flies through */}
      <ZoneGate zone={3}>
        {[-38, -42.5, -47, -51.5, -56].map((z, i) => (
          <group key={z} position={[0, 0.1, z]}>
            <ChromeTorus position={[0, 0, 0]} rotation={[0.05 * (i % 2 ? 1 : -1), 0, 0.32 * (i % 2 ? 1 : -1)]} radius={3.7} tube={0.13} />
            <LimeTorus position={[0, 0, 0.05]} rotation={[0.05 * (i % 2 ? 1 : -1), 0, 0.32 * (i % 2 ? 1 : -1)]} radius={3.2} tube={0.022} />
          </group>
        ))}
        {world.tunnel.map((card, i) => (
          <Card key={i} spec={card} texture={textures[card.img] ?? null} />
        ))}
      </ZoneGate>

      {/* proof — a standing ring with a halo of prints */}
      <ZoneGate zone={4}>
        <SpinGroup speed={0.045} reduce={reduce}>
          <group position={[0, 0.2, -74.4]}>
            <ChromeTorus position={[0, 0, 0]} rotation={[0.12, 0.05, 0]} radius={3.75} tube={0.15} />
            <LimeTorus position={[0, 0, 0.04]} rotation={[0.12, 0.05, 0]} radius={3.36} tube={0.024} />
            <Bob amp={0.14} speed={0.5} phase={0.6} reduce={reduce} position={[0, 0.1, 0]}>
              <mesh>
                <sphereGeometry args={[0.62, 48, 32]} />
                <ChromeMat roughness={0.08} env={1.6} />
              </mesh>
            </Bob>
          </group>
        </SpinGroup>
        {world.proofRing.map((card, i) => (
          <Card key={i} spec={card} texture={textures[card.img] ?? null} />
        ))}
      </ZoneGate>

      {/* why — a chrome obelisk with an orbit of prints */}
      <ZoneGate zone={5}>
        <group position={[0, 0.5, -89.6]}>
          <mesh rotation={[0, 0.5, 0]}>
            <boxGeometry args={[1.15, 11.5, 1.15]} />
            <ChromeMat roughness={0.17} env={1.25} dark />
          </mesh>
          <mesh position={[0.52, 0, 0.62]} rotation={[0, 0.5, 0]}>
            <boxGeometry args={[0.045, 8.8, 0.045]} />
            <meshBasicMaterial color={LIME} toneMapped={false} />
          </mesh>
          <LimeTorus position={[0, 0.4, 0]} rotation={[1.12, 0.25, 0.3]} radius={3.3} tube={0.035} />
          <ChromeTorus position={[0, 0.4, 0]} rotation={[1.12, 0.25, 0.3]} radius={3.7} tube={0.06} />
        </group>
        {world.whyRing.map((card, i) => (
          <Card key={i} spec={card} texture={textures[card.img] ?? null} />
        ))}
      </ZoneGate>

      {/* closing — the aperture returns, wider, ringed by prints */}
      <ZoneGate zone={6}>
        <SpinGroup speed={0.03} reduce={reduce}>
          <group position={[0, 0.5, -108]}>
            <ChromeTorus position={[0, 0, 0]} rotation={[0.1, 0, 0]} radius={5.0} tube={0.27} />
            <LimeTorus position={[0, 0, 0.05]} rotation={[0.1, 0, 0]} radius={4.55} tube={0.032} />
            <ChromeTorus position={[0, 0, -0.4]} rotation={[0.35, 0.2, 0.2]} radius={5.9} tube={0.045} />
          </group>
        </SpinGroup>
        {world.closingRing.map((card, i) => (
          <Card key={i} spec={card} texture={textures[card.img] ?? null} />
        ))}
      </ZoneGate>

      {lite ? null : (
        <points geometry={stars}>
          <pointsMaterial size={0.09} color="#cdd5ea" transparent opacity={0.75} sizeAttenuation depthWrite={false} />
        </points>
      )}
    </>
  );
}

function Rig({ reduce, narrow }: { reduce: boolean; narrow: boolean }) {
  const { camera, scene } = useThree();
  const pos = useRef(new THREE.Vector3(...KEYS[0].p));
  const look = useRef(new THREE.Vector3(...KEYS[0].l));
  const col = useRef(new THREE.Color(KEYS[0].bg));
  const fovRef = useRef(KEYS[0].fov);
  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpLook = useMemo(() => new THREE.Vector3(), []);
  const tmpCol = useMemo(() => new THREE.Color(), []);

  useFrame((state, delta) => {
    const step = Math.min(delta, 0.05);
    const zone = Math.min(KEYS.length - 2, Math.max(0, scrollState.zone));
    const u = Math.min(1, Math.max(0, scrollState.zoneT));
    const e = u * u * (3 - 2 * u);
    const a = KEYS[zone];
    const b = KEYS[zone + 1];
    const lerp = THREE.MathUtils.lerp;

    tmpPos.set(lerp(a.p[0], b.p[0], e), lerp(a.p[1], b.p[1], e), lerp(a.p[2], b.p[2], e));
    tmpLook.set(lerp(a.l[0], b.l[0], e), lerp(a.l[1], b.l[1], e), lerp(a.l[2], b.l[2], e));

    const t = state.clock.elapsedTime;
    const damp = reduce ? 1 : 1 - Math.exp(-4.2 * step);
    const driftX = reduce ? 0 : Math.sin(t * 0.25) * 0.1;
    const driftY = reduce ? 0 : Math.cos(t * 0.21) * 0.06;

    pos.current.x += (tmpPos.x + driftX + pointerState.nx * 0.5 + pointerState.biasX * 0.65 - pos.current.x) * damp;
    pos.current.y += (tmpPos.y + driftY - pointerState.ny * 0.3 + pointerState.biasY * 0.3 - pos.current.y) * damp;
    pos.current.z += (tmpPos.z + (narrow ? 2.6 : 0) - pos.current.z) * damp;

    look.current.x += (tmpLook.x + pointerState.nx * 0.25 + pointerState.biasX * 0.3 - look.current.x) * damp;
    look.current.y += (tmpLook.y - pointerState.ny * 0.18 - look.current.y) * damp;
    look.current.z += (tmpLook.z - look.current.z) * damp;

    camera.position.copy(pos.current);
    camera.lookAt(look.current);

    const roll = reduce ? 0 : lerp(a.roll, b.roll, e) + (zone === 3 ? Math.sin(u * Math.PI * 2) * 0.07 : 0);
    camera.rotateZ(roll);

    const fov = lerp(a.fov, b.fov, e);
    if (Math.abs(fov - fovRef.current) > 0.01) {
      fovRef.current = fov;
      const cam = camera as THREE.PerspectiveCamera;
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }

    tmpCol.copy(KEY_COLORS[zone]).lerp(KEY_COLORS[zone + 1], e);
    col.current.lerp(tmpCol, damp);
    if (scene.background instanceof THREE.Color) scene.background.copy(col.current);
    if (scene.fog) scene.fog.color.copy(col.current);
  });

  return null;
}

function StudioEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const rt = pmrem.fromScene(room, 0.04);
    scene.environment = rt.texture;
    return () => {
      scene.environment = null;
      rt.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
}

function Post({ bloom }: { bloom: boolean }) {
  const { gl, scene, camera, size } = useThree();
  const composer = useRef<EffectComposer | null>(null);

  useEffect(() => {
    if (!bloom) return;
    let c: EffectComposer | null = null;
    try {
      c = new EffectComposer(gl);
      c.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      c.addPass(new RenderPass(scene, camera));
      c.addPass(new UnrealBloomPass(new THREE.Vector2(size.width, size.height), 0.5, 0.55, 0.82));
      c.addPass(new OutputPass());
      c.setSize(size.width, size.height);
      composer.current = c;
    } catch {
      composer.current = null;
    }
    return () => {
      composer.current = null;
      c?.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bloom, gl, scene, camera]);

  useEffect(() => {
    composer.current?.setSize(size.width, size.height);
  }, [size.width, size.height]);

  const tick = useRef(0);

  useFrame(() => {
    if (composer.current) {
      composer.current.render();
      return;
    }
    tick.current += 1;
    if (liteMode && tick.current % 2 !== 0) return;
    gl.render(scene, camera);
  }, 1);

  return null;
}

export default function RisoScene({ images }: { images: string[] }) {
  const narrow = useRef(typeof window !== "undefined" ? window.innerWidth < 760 : false).current;
  const lite = useRef(!detectHardware()).current;
  liteMode = lite;
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduce(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const pool = useMemo(() => {
    const unique = Array.from(new Set(images.filter(Boolean))).slice(0, 54);
    return unique.length ? unique : ["/generated/cover-ai.jpg"];
  }, [images]);

  const textures = useCardTextures(pool);
  const world = useMemo(() => buildWorld(pool.length, narrow, lite), [pool.length, narrow, lite]);

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none" }} aria-hidden="true">
      <Canvas
        dpr={lite ? 0.5 : [1, narrow ? 1.25 : 1.6]}
        gl={{
          antialias: !lite,
          alpha: false,
          powerPreference: "high-performance",
          toneMapping: THREE.NeutralToneMapping,
        }}
        camera={{ fov: 38, near: 0.1, far: 260, position: [0.15, 0.3, 10.9] }}
      >
        <color attach="background" args={[DEEP]} />
        <fog attach="fog" args={[DEEP, 9, 54]} />
        {lite ? null : <StudioEnvironment />}
        <Rig reduce={reduce} narrow={narrow} />
        <World world={world} textures={textures} reduce={reduce} lite={lite} />
        <Post bloom={!narrow && !lite} />
      </Canvas>
    </div>
  );
}
