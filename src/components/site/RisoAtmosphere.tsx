"use client";

import { useEffect, useRef } from "react";
import styles from "./risoAtmosphere.module.css";

export default function RisoAtmosphere() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let px = 0;
    let py = 0;
    let tx = 0;
    let ty = 0;
    let sy = 0;

    const onPointer = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      tx = (event.clientX / window.innerWidth - 0.5) * 2;
      ty = (event.clientY / window.innerHeight - 0.5) * 2;
    };
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      sy = Math.min(1, Math.max(0, window.scrollY / max));
    };
    const tick = () => {
      px += (tx - px) * 0.06;
      py += (ty - py) * 0.06;
      root.style.setProperty("--px", px.toFixed(4));
      root.style.setProperty("--py", py.toFixed(4));
      root.style.setProperty("--sy", sy.toFixed(4));
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div ref={rootRef} className={styles.root} aria-hidden="true">
      <span className={styles.liquid} />
      <span className={styles.orbA} />
      <span className={styles.orbB} />
      <span className={styles.orbC} />
      <span className={styles.orbD} />
      <span className={styles.sheen} />
      <span className={styles.grid} />
      <span className={styles.vignette} />
    </div>
  );
}
