"use client";

import { useEffect, useMemo, useRef } from "react";
import styles from "./ribbon.module.css";

export default function Ribbon({ images }: { images: string[] }) {
  const rowA = useRef<HTMLDivElement>(null);
  const rowB = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);

  const strip = useMemo(() => {
    const pool = images.filter(Boolean);
    if (!pool.length) return [];
    return [...pool, ...pool];
  }, [images]);

  useEffect(() => {
    const a = rowA.current;
    const b = rowB.current;
    const section = sectionRef.current;
    if (!a || !b || !section || !strip.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let x = 0;
    let speed = 0;
    let lastY = window.scrollY;
    let raf = 0;
    let visible = true;
    let width = 0;

    const measure = () => {
      width = a.scrollWidth / 2;
    };
    measure();
    window.addEventListener("resize", measure);

    const onScroll = () => {
      const y = window.scrollY;
      speed = Math.max(-18, Math.min(18, speed + (y - lastY) * 0.09));
      lastY = y;
    };
    const io = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? true;
    });
    io.observe(section);

    const frame = () => {
      if (visible && width > 0) {
        speed *= 0.93;
        x -= 0.55 + speed;
        if (x <= -width) x += width;
        if (x > 0) x -= width;
        a.style.transform = `translate3d(${x}px, 0, 0)`;
        const y = -width - x * 0.85;
        b.style.transform = `translate3d(${((y % width) + width) % width - width}px, 0, 0)`;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", onScroll);
    };
  }, [strip.length]);

  if (!strip.length) return null;

  return (
    <section ref={sectionRef} className={styles.band} aria-label="A stream of recent thumbnails">
      <div className={styles.rowWrap}>
        <div className={styles.row} ref={rowA}>
          {strip.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={`a-${i}`} src={src} alt="" loading="lazy" draggable={false} />
          ))}
        </div>
      </div>
      <div className={`${styles.rowWrap} ${styles.rowWrapB}`}>
        <div className={`${styles.row} ${styles.rowReverse}`} ref={rowB}>
          {strip.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={`b-${i}`} src={src} alt="" loading="lazy" draggable={false} />
          ))}
        </div>
      </div>
    </section>
  );
}
