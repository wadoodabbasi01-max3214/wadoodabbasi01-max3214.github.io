"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./liquid.module.css";

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uScroll;
uniform float uSpeed;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = rot * p * 2.02 + 11.3;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / max(uRes.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0) * 1.55;
  float t = uTime * 0.055 + uScroll * 1.35;

  // pointer stirs the liquid: soft repulsion + swirl
  vec2 m = vec2(uMouse.x * aspect * 0.5, uMouse.y * 0.5) * 1.2;
  vec2 toM = p - m;
  float md = length(toM);
  float pull = exp(-md * 2.6);
  float ang = pull * (0.9 + 0.35 * sin(uTime * 0.7));
  float cs = cos(ang), sn = sin(ang);
  p = m + mat2(cs, -sn, sn, cs) * toM;
  p += normalize(toM + 0.0001) * pull * 0.14;

  // domain-warped flow
  vec2 q = vec2(
    fbm(p * 1.1 + vec2(0.0, t)),
    fbm(p * 1.1 + vec2(4.7, -t + 2.0))
  );
  vec2 r = vec2(
    fbm(p * 1.15 + 3.2 * q + vec2(1.7, 9.2) + t * 0.6),
    fbm(p * 1.15 + 3.2 * q + vec2(8.3, 2.8) - t * 0.5)
  );
  float f = fbm(p * 1.2 + 2.4 * r + vec2(0.0, t * 0.4 + uScroll * 2.2));

  float boost = 0.12 * clamp(uSpeed, 0.0, 1.0);
  float band = 0.5 + 0.5 * sin((f * 5.5 + r.x * 2.2 + q.y * 1.4 + uScroll * 2.6 + t) * 3.14159);

  vec3 pearl = vec3(0.955, 0.962, 0.978);
  vec3 blue = vec3(0.20, 0.52, 0.98);
  vec3 aqua = vec3(0.26, 0.80, 1.00);
  vec3 lilac = vec3(0.58, 0.50, 1.00);
  vec3 peach = vec3(1.00, 0.72, 0.58);

  vec3 col = pearl;
  float wBlue = smoothstep(0.22, 0.86, 0.55 * f + 0.45 * band + boost);
  col = mix(col, blue, wBlue * 0.26);
  float wAqua = smoothstep(0.30, 0.92, r.y + 0.18 * sin(uScroll * 6.28));
  col = mix(col, aqua, wAqua * 0.22);
  float wLilac = smoothstep(0.34, 0.95, r.x * 0.7 + q.x * 0.5);
  col = mix(col, lilac, wLilac * 0.2);
  float wPeach = smoothstep(0.42, 0.98, q.y * 0.75 + f * 0.35);
  col = mix(col, peach, wPeach * 0.2);

  // silk highlight running along the folds
  float sheen = pow(smoothstep(0.55, 1.0, band), 5.0);
  col = mix(col, vec3(1.0), sheen * 0.4);
  float core = smoothstep(0.36, 0.0, md) * pull;
  col = mix(col, vec3(0.86, 0.95, 1.0), core * 0.35);

  // pearl vignette keeps text zones calm
  float vig = smoothstep(0.35, 1.15, length((uv - 0.5) * vec2(1.0, 1.15)));
  col = mix(col, pearl, vig * 0.42);

  // fine grain against banding
  col += (hash(uv * uRes + fract(uTime) * 60.0) - 0.5) * 0.016;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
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

export default function LiquidBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
    });
    if (!gl) {
      setFallback(true);
      return;
    }
    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) {
      setFallback(true);
      return;
    }
    const program = gl.createProgram();
    if (!program) {
      setFallback(true);
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setFallback(true);
      return;
    }
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, "uRes");
    const uTime = gl.getUniformLocation(program, "uTime");
    const uMouse = gl.getUniformLocation(program, "uMouse");
    const uScroll = gl.getUniformLocation(program, "uScroll");
    const uSpeed = gl.getUniformLocation(program, "uSpeed");

    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduce = reduceQuery.matches;

    let width = 1;
    let height = 1;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const scale = window.innerWidth < 700 ? 0.55 : 0.7;
      width = Math.max(1, Math.round(window.innerWidth * dpr * scale));
      height = Math.max(1, Math.round(window.innerHeight * dpr * scale));
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
      gl.uniform2f(uRes, width, height);
    };
    resize();

    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let targetScroll = 0;
    let curScroll = 0;
    let lastY = window.scrollY;
    let speed = 0;
    let raf = 0;
    let visible = true;
    const start = performance.now();

    const onPointer = (event: PointerEvent) => {
      targetX = (event.clientX / window.innerWidth) * 2 - 1;
      targetY = -((event.clientY / window.innerHeight) * 2 - 1);
    };
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const next = window.scrollY / max;
      speed = Math.min(1, Math.abs(window.scrollY - lastY) / 70);
      lastY = window.scrollY;
      targetScroll = next;
    };
    const onMotion = () => {
      reduce = reduceQuery.matches;
      if (reduce) draw(performance.now());
    };
    const onVis = () => {
      visible = !document.hidden;
      if (visible && !reduce) raf = requestAnimationFrame(frame);
    };

    const draw = (now: number) => {
      const t = reduce ? 18 : (now - start) / 1000;
      curX += (targetX - curX) * 0.06;
      curY += (targetY - curY) * 0.06;
      curScroll += (targetScroll - curScroll) * 0.05;
      speed *= 0.94;
      gl.uniform1f(uTime, t);
      gl.uniform2f(uMouse, curX, curY);
      gl.uniform1f(uScroll, curScroll);
      gl.uniform1f(uSpeed, speed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const frame = (now: number) => {
      if (visible && !reduce) {
        draw(now);
        raf = requestAnimationFrame(frame);
      }
    };

    onScroll();
    curScroll = targetScroll;
    targetX = curX = 0.2;
    targetY = curY = 0.15;
    draw(performance.now());

    window.addEventListener("resize", resize);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });
    reduceQuery.addEventListener("change", onMotion);
    document.addEventListener("visibilitychange", onVis);
    if (!reduce) raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointer);
      reduceQuery.removeEventListener("change", onMotion);
      document.removeEventListener("visibilitychange", onVis);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buffer);
    };
  }, []);

  return (
    <div className={styles.wrap} aria-hidden="true">
      {fallback ? (
        <div className={styles.fallback} />
      ) : (
        <canvas ref={canvasRef} className={styles.canvas} />
      )}
      <div className={styles.veil} />
    </div>
  );
}
