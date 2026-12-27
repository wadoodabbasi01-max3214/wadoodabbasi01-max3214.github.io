"use client";

import { useEffect } from "react";
import styles from "./site.module.css";

export default function ClothCurtain() {
  useEffect(() => {
    const root = document.documentElement;
    let raf = 0;

    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const y = window.scrollY;
      const p = Math.min(1, Math.max(0, y / max));
      root.style.setProperty("--scroll-p", p.toFixed(4));
      root.style.setProperty("--paper-shift", `${Math.round(y * 0.22)}px`);
      root.style.setProperty("--roll-drop", `${Math.round(Math.sin(p * Math.PI) * 10)}px`);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className={styles.curtain} aria-hidden="true">
      <div className={styles.paperSheet}>
        <div className={styles.paperFolds} />
      </div>
      <div className={styles.scrollRollTop} />
      <div className={styles.scrollRollBottom} />
    </div>
  );
}
