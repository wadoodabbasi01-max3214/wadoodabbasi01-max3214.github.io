"use client";

import { useEffect, useRef } from "react";
import { cameraEngine, cameraFrame, clamp, formatFocusDistance, formatTimecode } from "@/lib/camera";
import type { CameraFrame } from "@/lib/camera";
import styles from "./camera.module.css";

function LiveHUD() {
  const hostRef = useRef<HTMLDivElement>(null);
  const bracketRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLSpanElement>(null);
  const tcRef = useRef<HTMLSpanElement>(null);
  const lensRef = useRef<HTMLSpanElement>(null);
  const apRef = useRef<HTMLSpanElement>(null);
  const sceneRef = useRef<HTMLSpanElement>(null);
  const distRef = useRef<HTMLSpanElement>(null);
  const distBarRef = useRef<HTMLElement>(null);
  const evRef = useRef<HTMLElement>(null);
  const modeRef = useRef<HTMLSpanElement>(null);
  const focusTagRef = useRef<HTMLSpanElement>(null);
  const focusLabelRef = useRef<HTMLSpanElement>(null);
  const focusMetaRef = useRef<HTMLSpanElement>(null);
  const motionRef = useRef<HTMLSpanElement>(null);
  const scriptRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let last = { status: "", tc: "", lens: "", ap: "", scene: "", dist: "", mode: "", tag: "", label: "", meta: "" };

    const render = (f: CameraFrame) => {
      const host = hostRef.current;
      if (!host) return;
      const active = f.active || f.hud > 0.02;
      host.style.visibility = active ? "visible" : "hidden";
      host.dataset.active = active ? "true" : "false";
      host.dataset.locked = f.locked ? "true" : "false";
      host.dataset.live = f.motion > 0.06 || f.pulse > 0.06 ? "true" : "false";
      host.dataset.focus = f.focus ? f.focus.kind : "none";
      host.dataset.section = f.sectionId;

      const bracket = bracketRef.current;
      if (bracket) {
        const b = f.focus?.bracket;
        if (b && f.focusStrength > 0.01) {
          bracket.style.opacity = "1";
          bracket.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0)`;
          bracket.style.width = `${b.w.toFixed(1)}px`;
          bracket.style.height = `${b.h.toFixed(1)}px`;
        } else {
          bracket.style.opacity = "0";
        }
      }

      const status = f.locked ? "AF LOCK" : f.focus ? "SEARCHING" : f.motion > 0.24 ? "TRACKING" : "STANDBY";
      if (status !== last.status && statusRef.current) {
        statusRef.current.textContent = status;
        last.status = status;
      }
      const tc = formatTimecode(f.time);
      if (tc !== last.tc && tcRef.current) {
        tcRef.current.textContent = tc;
        last.tc = tc;
      }
      const lens = `${Math.round(f.lens)}mm`;
      if (lens !== last.lens && lensRef.current) {
        lensRef.current.textContent = lens;
        last.lens = lens;
      }
      if (f.aperture !== last.ap && apRef.current) {
        apRef.current.textContent = f.aperture;
        last.ap = f.aperture;
      }
      if (f.sceneLabel !== last.scene && sceneRef.current) {
        sceneRef.current.textContent = f.sceneLabel;
        last.scene = f.sceneLabel;
      }
      const dist = formatFocusDistance(f.focusDistance);
      if (dist !== last.dist && distRef.current) {
        distRef.current.textContent = dist;
        last.dist = dist;
      }
      if (distBarRef.current) {
        distBarRef.current.style.transform = `scaleX(${clamp(f.focusDistance / 4, 0.04, 1).toFixed(3)})`;
      }
      if (evRef.current) {
        const ev = clamp(0.5 + f.exposure * 3 + f.pulse * 0.25, 0, 1);
        evRef.current.style.left = `${(ev * 100).toFixed(1)}%`;
      }
      const mode = f.locked ? "AF-C · LOCK" : f.focus ? "AF-C" : "MF · HOLD";
      if (mode !== last.mode && modeRef.current) {
        modeRef.current.textContent = mode;
        last.mode = mode;
      }
      const tag = f.locked ? "LOCK" : "AF";
      if (tag !== last.tag && focusTagRef.current) {
        focusTagRef.current.textContent = tag;
        last.tag = tag;
      }
      const label = f.focus?.label ?? "";
      if (label !== last.label && focusLabelRef.current) {
        focusLabelRef.current.textContent = label;
        last.label = label;
      }
      const meta = f.focus ? formatFocusDistance(f.focusDistance).replace(" ", "") : "";
      if (meta !== last.meta && focusMetaRef.current) {
        focusMetaRef.current.textContent = meta;
        last.meta = meta;
      }
      if (motionRef.current) {
        motionRef.current.style.transform = `scaleX(${clamp(0.08 + f.motion * 0.92, 0.08, 1).toFixed(3)})`;
      }
      if (scriptRef.current) {
        scriptRef.current.style.transform = `scaleY(${clamp(f.focus ? 0.35 + f.focusProgress * 0.65 : 0.18 + f.motion * 0.4, 0.18, 1).toFixed(3)})`;
      }
    };

    render(cameraFrame);
    return cameraEngine.subscribe(render);
  }, []);

  return (
    <div ref={hostRef} className={`${styles.hud} ${styles.live}`} aria-hidden="true" data-cam-hud="live">
      <div className={styles.corners}>
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className={styles.grid}>
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className={styles.reticle}>
        <i />
        <i />
        <i />
        <i />
        <span />
      </div>
      <div className={styles.horizon}>
        <i />
        <i />
        <i />
      </div>

      <div className={`${styles.bar} ${styles.topLeft}`}>
        <span className={styles.rec} />
        <span ref={statusRef} className={styles.status}>
          STANDBY
        </span>
        <span className={styles.sep}>/</span>
        <span ref={tcRef} className={styles.tc}>
          00:00:00:00
        </span>
      </div>

      <div className={`${styles.bar} ${styles.topRight}`}>
        <span ref={lensRef}>24mm</span>
        <span className={styles.sep}>·</span>
        <span ref={apRef}>f/1.8</span>
      </div>

      <div className={`${styles.bar} ${styles.bottomLeft}`}>
        <span ref={sceneRef} className={styles.scene}>
          Opening shot
        </span>
        <span className={styles.sep}>/</span>
        <span className={styles.distWrap}>
          <span ref={distRef}>1.15 m</span>
          <span className={styles.distTrack}>
            <i ref={distBarRef} />
          </span>
        </span>
      </div>

      <div className={`${styles.bar} ${styles.bottomRight}`}>
        <span className={styles.evLabel}>EV</span>
        <span className={styles.evTrack}>
          <i />
          <i />
          <i />
          <i />
          <i />
          <b ref={evRef} />
        </span>
        <span ref={modeRef} className={styles.mode}>
          AF-C
        </span>
      </div>

      <span className={styles.motion}>
        <span ref={motionRef} />
      </span>
      <span className={styles.script}>
        <span ref={scriptRef} />
      </span>

      <div ref={bracketRef} className={styles.bracket}>
        <i className={`${styles.bc} ${styles.tl}`} />
        <i className={`${styles.bc} ${styles.tr}`} />
        <i className={`${styles.bc} ${styles.bl}`} />
        <i className={`${styles.bc} ${styles.br}`} />
        <span className={styles.lockPulse} />
        <span className={styles.bracketTag}>
          <span className={styles.bracketDot} />
          <span ref={focusTagRef} className={styles.bracketTagKind}>
            AF
          </span>
          <span ref={focusLabelRef} className={styles.bracketLabel} />
          <span ref={focusMetaRef} className={styles.bracketMeta} />
        </span>
      </div>
    </div>
  );
}

function IntroHUD() {
  return (
    <div className={`${styles.hud} ${styles.intro}`} aria-hidden="true" data-cam-hud="intro">
      <div className={styles.corners}>
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className={styles.grid}>
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className={styles.reticle}>
        <i />
        <i />
        <i />
        <i />
        <span />
      </div>
      <div className={styles.introHorizon} />

      <div className={`${styles.bar} ${styles.topLeft}`}>
        <span className={styles.rec} />
        <span className={styles.status}>CAM 01</span>
        <span className={styles.sep}>/</span>
        <span className={styles.tc}>00:00:03:12</span>
      </div>
      <div className={`${styles.bar} ${styles.topRight}`}>
        <span>24mm</span>
        <span className={styles.sep}>·</span>
        <span>f/1.8</span>
      </div>
      <div className={`${styles.bar} ${styles.bottomLeft}`}>
        <span className={styles.scene}>Opening shot</span>
        <span className={styles.sep}>/</span>
        <span>0.80 m</span>
      </div>
      <div className={`${styles.bar} ${styles.bottomRight}`}>
        <span className={styles.evLabel}>EV</span>
        <span className={styles.evTrack}>
          <i />
          <i />
          <i />
          <i />
          <i />
          <b className={styles.evIntro} />
        </span>
        <span className={styles.mode}>AF-S</span>
      </div>

      <div className={styles.introSweep}>
        <i className={`${styles.bc} ${styles.tl}`} />
        <i className={`${styles.bc} ${styles.tr}`} />
        <i className={`${styles.bc} ${styles.bl}`} />
        <i className={`${styles.bc} ${styles.br}`} />
        <span className={styles.sweepTag}>
          <b>AF-S</b>
          <span>SEARCHING</span>
        </span>
      </div>
      <div className={styles.introLock}>
        <i className={`${styles.bc} ${styles.tl}`} />
        <i className={`${styles.bc} ${styles.tr}`} />
        <i className={`${styles.bc} ${styles.bl}`} />
        <i className={`${styles.bc} ${styles.br}`} />
        <span className={styles.lockPulse} />
        <span className={styles.sweepTag}>
          <b>AF LOCK</b>
          <span>SUBJECT · 0.80m</span>
        </span>
      </div>
      <div className={styles.introScan} />
    </div>
  );
}

export default function CameraHUD({ variant = "live" }: { variant?: "live" | "intro" }) {
  if (variant === "intro") return <IntroHUD />;
  return <LiveHUD />;
}
