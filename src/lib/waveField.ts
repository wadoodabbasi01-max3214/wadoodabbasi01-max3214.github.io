// Real-time 2D wave-equation solver on the GPU (ping-pong render targets).
// State texel: R = current height, G = previous height. Heights stay within [-1.5, 1.5].
// Float targets store the state as-is; 8-bit targets store it biased into [0, 1].

export type WaveDome = { x: number; y: number; radius: number; amp: number };

export type WaveField = {
  readonly width: number;
  readonly height: number;
  readonly texture: WebGLTexture | null;
  readonly texel: readonly [number, number];
  // Post shaders decode height with: h = raw * decode[0] - decode[1].
  readonly decode: readonly [number, number];
  resize(pixelWidth: number, pixelHeight: number): void;
  splat(x: number, y: number, radius: number, amp: number): void;
  step(dome: WaveDome | null, dt: number): void;
  clear(): void;
  dispose(): void;
};

const VERT = `#version 300 es
layout(location = 0) in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

// uEnc = (range, bias): stored = value * range + bias; value = (stored - bias) / range
const STEP_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uState;
uniform vec2 uTexel;
uniform float uAspect;
uniform float uDamp;
uniform float uSpeed;
uniform vec4 uDome;
uniform vec2 uEnc;
uniform float uPin;
in vec2 vUv;
out vec4 outColor;

float hAt(vec2 uv) {
  return (texture(uState, uv).r - uEnc.y) / uEnc.x;
}

void main() {
  float h = hAt(vUv);
  float prev = (texture(uState, vUv).g - uEnc.y) / uEnc.x;
  vec2 dx = vec2(uTexel.x, 0.0);
  vec2 dy = vec2(0.0, uTexel.y);
  float lap = hAt(vUv + dx) + hAt(vUv - dx) + hAt(vUv + dy) + hAt(vUv - dy) - 4.0 * h;
  float next = (2.0 * h - prev) * uDamp + lap * uSpeed;

  // pointer lens: a soft glass dome pinned under the pointer, so the surface bends around it
  if (uDome.z > 0.0001) {
    vec2 d = (vUv - uDome.xy) * vec2(uAspect, 1.0);
    float q = exp(-dot(d, d) / (uDome.z * uDome.z));
    next = mix(next, uDome.w * q, q * uPin);
  }

  // absorbing frame: waves fade out before they reach the edge instead of bouncing
  float edge = min(min(vUv.x, 1.0 - vUv.x) * uAspect, min(vUv.y, 1.0 - vUv.y));
  next *= mix(0.84, 1.0, smoothstep(0.0, 0.06, edge));
  next = clamp(next, -1.5, 1.5);
  outColor = vec4(next * uEnc.x + uEnc.y, h * uEnc.x + uEnc.y, 0.0, 1.0);
}`;

const SPLAT_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uState;
uniform vec4 uSplat;
uniform float uAspect;
uniform vec2 uEnc;
in vec2 vUv;
out vec4 outColor;

void main() {
  vec2 raw = texture(uState, vUv).rg;
  vec2 s = (raw - uEnc.y) / uEnc.x;
  vec2 d = (vUv - uSplat.xy) * vec2(uAspect, 1.0);
  float q = exp(-dot(d, d) / max(uSplat.z * uSplat.z, 1e-6));
  float h = clamp(s.r + q * uSplat.w, -1.5, 1.5);
  outColor = vec4(h * uEnc.x + uEnc.y, s.g * uEnc.x + uEnc.y, 0.0, 1.0);
}`;

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.error("[wave shader]", gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

function link(gl: WebGL2RenderingContext, fragSrc: string) {
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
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
    console.error("[wave link]", gl.getProgramInfoLog(prog));
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

export function createWaveField(
  gl: WebGL2RenderingContext,
  options: { maxSize?: number; damping?: number; speed?: number; crisp?: number } = {},
): WaveField | null {
  const maxSize = options.maxSize ?? 168;
  const damping = options.damping ?? 0.991;
  const speed = options.speed ?? 0.34;
  const pinStrength = options.crisp ?? 0.3;
  const floatOk = Boolean(
    gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"),
  );
  const internalFormat = floatOk ? gl.RGBA16F : gl.RGBA8;
  const type = floatOk ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
  const enc: [number, number] = floatOk ? [1, 0] : [0.5, 0.5];
  const decode: [number, number] = floatOk ? [1, 0] : [2, 1];

  const stepProg = link(gl, STEP_FRAG);
  const splatProg = link(gl, SPLAT_FRAG);
  if (!stepProg || !splatProg) return null;

  const vao = gl.createVertexArray();
  const buf = gl.createBuffer();
  if (!vao || !buf) return null;
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  const uStep = {
    state: gl.getUniformLocation(stepProg, "uState"),
    texel: gl.getUniformLocation(stepProg, "uTexel"),
    aspect: gl.getUniformLocation(stepProg, "uAspect"),
    damp: gl.getUniformLocation(stepProg, "uDamp"),
    speed: gl.getUniformLocation(stepProg, "uSpeed"),
    dome: gl.getUniformLocation(stepProg, "uDome"),
    enc: gl.getUniformLocation(stepProg, "uEnc"),
    pin: gl.getUniformLocation(stepProg, "uPin"),
  };
  const uSplat = {
    state: gl.getUniformLocation(splatProg, "uState"),
    splat: gl.getUniformLocation(splatProg, "uSplat"),
    aspect: gl.getUniformLocation(splatProg, "uAspect"),
    enc: gl.getUniformLocation(splatProg, "uEnc"),
  };

  let simW = 0;
  let simH = 0;
  let targets: WebGLTexture[] = [];
  let frames: WebGLFramebuffer[] = [];
  let read = 0;
  let pending: number[][] = [];

  const disposeTargets = () => {
    targets.forEach((t) => gl.deleteTexture(t));
    frames.forEach((f) => gl.deleteFramebuffer(f));
    targets = [];
    frames = [];
  };

  const bindState = (tex: WebGLTexture | null) => {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
  };

  const clear = () => {
    if (frames.length === 0) return;
    const zero = floatOk ? 0 : 0.5;
    gl.clearColor(zero, zero, 0, 0);
    for (const frame of frames) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };

  const field: WaveField = {
    get width() {
      return simW;
    },
    get height() {
      return simH;
    },
    get texture() {
      return targets[read] ?? null;
    },
    get texel() {
      return [1 / Math.max(1, simW), 1 / Math.max(1, simH)] as const;
    },
    get decode() {
      return decode as readonly [number, number];
    },
    resize(pixelWidth: number, pixelHeight: number) {
      const longest = Math.max(pixelWidth, pixelHeight, 2);
      const s = Math.min(1, maxSize / longest);
      const nextW = Math.max(16, Math.round(pixelWidth * s));
      const nextH = Math.max(16, Math.round(pixelHeight * s));
      if (nextW === simW && nextH === simH) return;
      disposeTargets();
      simW = nextW;
      simH = nextH;
      for (let i = 0; i < 2; i++) {
        const tex = gl.createTexture();
        const frame = gl.createFramebuffer();
        if (!tex || !frame) continue;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, simW, simH, 0, gl.RGBA, type, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        targets.push(tex);
        frames.push(frame);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      read = 0;
      clear();
    },
    splat(x: number, y: number, radius: number, amp: number) {
      if (targets.length === 0) return;
      if (pending.length > 24) pending = pending.slice(-12);
      pending.push([x, y, radius, amp]);
    },
    step(dome: WaveDome | null, dt: number) {
      if (targets.length === 0) return;
      const aspect = simW / Math.max(1, simH);
      // frame-rate independent speed; the solver stays stable up to 4 substeps per frame
      const substeps = Math.max(1, Math.min(4, Math.round(dt * 60)));
      const splats = pending;
      pending = [];

      gl.bindVertexArray(vao);
      for (let s = 0; s < substeps; s++) {
        if (s === 0) {
          for (const [sx, sy, sr, sa] of splats) {
            const src = targets[read];
            const dst = 1 - read;
            gl.bindFramebuffer(gl.FRAMEBUFFER, frames[dst]);
            gl.viewport(0, 0, simW, simH);
            gl.useProgram(splatProg);
            bindState(src);
            gl.uniform1i(uSplat.state, 0);
            gl.uniform4f(uSplat.splat, sx, sy, sr, sa);
            gl.uniform1f(uSplat.aspect, aspect);
            gl.uniform2f(uSplat.enc, enc[0], enc[1]);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            read = dst;
          }
        }
        const src = targets[read];
        const dst = 1 - read;
        gl.bindFramebuffer(gl.FRAMEBUFFER, frames[dst]);
        gl.viewport(0, 0, simW, simH);
        gl.useProgram(stepProg);
        bindState(src);
        gl.uniform1i(uStep.state, 0);
        gl.uniform2f(uStep.texel, 1 / simW, 1 / simH);
        gl.uniform1f(uStep.aspect, aspect);
        gl.uniform1f(uStep.damp, damping);
        gl.uniform1f(uStep.speed, speed);
        gl.uniform2f(uStep.enc, enc[0], enc[1]);
        gl.uniform1f(uStep.pin, pinStrength);
        if (dome && dome.amp !== 0 && dome.radius > 0) {
          gl.uniform4f(uStep.dome, dome.x, dome.y, dome.radius, dome.amp);
        } else {
          gl.uniform4f(uStep.dome, 0, 0, 0, 0);
        }
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        read = dst;
      }
      gl.bindVertexArray(null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    clear,
    dispose() {
      disposeTargets();
      gl.deleteVertexArray(vao);
      gl.deleteBuffer(buf);
      gl.deleteProgram(stepProg);
      gl.deleteProgram(splatProg);
    },
  };

  return field;
}
