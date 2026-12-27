"use client";

import { useEffect, useRef } from "react";
import styles from "./scrollstage.module.css";

const ROWS = 8;
const SPACING = 680;
const DEPTH = (ROWS - 1) * SPACING + 1200;

export default function ScrollStage({ images }: { images: string[] }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const stage = stageRef.current;
    const world = worldRef.current;
    if (!stage || !world || images.length === 0) return;

    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduce = reduceQuery.matches;
    let raf = 0;
    let pointerX = 0;
    let pointerY = 0;
    let smoothX = 0;
    let smoothY = 0;
    let smoothP = 0;

    const layout = () => {
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 800;
      const wallX = Math.min(Math.max(vw * 0.36, 300), 620);
      for (let i = 0; i < ROWS * 2; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        const row = Math.floor(i / 2);
        const side = i % 2 === 0 ? -1 : 1;
        const x = side * wallX;
        const y = (row % 2 === 0 ? -1 : 1) * vh * 0.05;
        const z = -row * SPACING - 820;
        const ry = side * -26;
        el.style.transform =
          `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) ` +
          `rotateY(${ry}deg)`;
      }
    };

    const tick = () => {
      raf = window.requestAnimationFrame(tick);
      if (reduce) {
        stage.style.opacity = "0";
        return;
      }
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const target = Math.max(0, Math.min(1, window.scrollY / max));
      smoothP += (target - smoothP) * 0.055;
      smoothX += (pointerX - smoothX) * 0.05;
      smoothY += (pointerY - smoothY) * 0.05;

      const camZ = smoothP * DEPTH;
      world.style.transform =
        `translate3d(${(-smoothX * 14).toFixed(2)}px, ${(smoothY * 8).toFixed(2)}px, ${camZ.toFixed(1)}px) ` +
        `rotateY(${(smoothX * 2.4).toFixed(2)}deg) rotateX(${(-smoothY * 1.4).toFixed(2)}deg)`;

      const fadeIn = Math.max(0, Math.min(1, (smoothP - 0.02) / 0.05));
      const fadeOut = 1 - Math.max(0, Math.min(1, (smoothP - 0.9) / 0.08));
      stage.style.opacity = (fadeIn * fadeOut * 0.9).toFixed(3);
    };

    const onPointer = (event: PointerEvent) => {
      pointerX = (event.clientX / (window.innerWidth || 1) - 0.5) * 2;
      pointerY = (event.clientY / (window.innerHeight || 1) - 0.5) * 2;
    };
    const onReduce = () => {
      reduce = reduceQuery.matches;
    };

    layout();
    window.addEventListener("resize", layout);
    window.addEventListener("pointermove", onPointer, { passive: true });
    reduceQuery.addEventListener("change", onReduce);
    raf = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", layout);
      window.removeEventListener("pointermove", onPointer);
      reduceQuery.removeEventListener("change", onReduce);
    };
  }, [images]);

  if (images.length === 0) return null;

  return (
    <div ref={stageRef} className={styles.stage} aria-hidden="true">
      <div ref={worldRef} className={styles.world}>
        {Array.from({ length: ROWS * 2 }, (_, i) => {
          const row = Math.floor(i / 2);
          return (
            <figure
              key={i}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              className={styles.card}
            >
              <span className={styles.frame}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={images[(row * 2 + (i % 2)) % images.length]}
                  alt=""
                  loading={i < 8 ? "eager" : "lazy"}
                  draggable={false}
                />
              </span>
            </figure>
          );
        })}
        <span className={styles.portal} />
      </div>
      <span className={styles.vignette} />
    </div>
  );
}
