"use client";

import { useEffect, useState } from "react";
import styles from "./inkHud.module.css";

const SCENES: { id: string; label: string }[] = [
  { id: "top", label: "Scene 01 · Hook" },
  { id: "reveals", label: "Scene 02 · Before / After" },
  { id: "proof", label: "Scene 03 · Proof" },
  { id: "process", label: "Scene 04 · Process" },
  { id: "work", label: "Scene 05 · Portfolio" },
  { id: "closing", label: "Scene 06 · Brief" },
];

const pad = (n: number) => String(n).padStart(2, "0");

export default function InkHUD() {
  const [frames, setFrames] = useState(0);
  const [scene, setScene] = useState(0);
  const [nearFooter, setNearFooter] = useState(false);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    const start = performance.now();
    const id = window.setInterval(() => {
      setFrames(Math.floor((performance.now() - start) / (1000 / 24)));
    }, 83);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let raf = 0;
    let idle = 0;
    const measure = () => {
      raf = 0;
      const marker = window.innerHeight * 0.38;
      let active = 0;
      SCENES.forEach((item, i) => {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= marker) active = i;
      });
      setScene(active);
      const closing = document.getElementById("closing");
      const atFooter = closing ? closing.getBoundingClientRect().top <= window.innerHeight * 0.78 : false;
      setNearFooter(atFooter);
    };
    const onScroll = () => {
      setMoving(true);
      if (idle) window.clearTimeout(idle);
      idle = window.setTimeout(() => setMoving(false), 480);
      if (!raf) raf = window.requestAnimationFrame(measure);
    };
    const onResize = () => {
      if (!raf) raf = window.requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      if (idle) window.clearTimeout(idle);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const totalSec = Math.floor(frames / 24);
  const tc = `${pad(Math.floor(totalSec / 60))}:${pad(totalSec % 60)}:${pad(frames % 24)}`;
  const total = SCENES.length;
  const hidden = nearFooter || !moving;

  return (
    <div className={`${styles.hud} ${hidden ? styles.hudHidden : ""}`} aria-hidden="true">
      <span className={styles.rec}>
        <span className={styles.dot} />
        REC
      </span>
      <span className={styles.time}>{tc}</span>
      <span className={styles.sep} />
      <span className={styles.scene}>{SCENES[scene].label}</span>
      <span className={styles.count}>
        {pad(scene + 1)}/{pad(total)}
      </span>
    </div>
  );
}
