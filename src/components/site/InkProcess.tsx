"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform } from "framer-motion";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { Clock, Lightbulb, PackageCheck, PenTool, Send } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import InkTitle from "./InkTitle";
import ink from "./ink.module.css";
import styles from "./inkProcess.module.css";

type Step = {
  no: string;
  title: string;
  text: string;
  icon: LucideIcon;
};

const STEPS: Step[] = [
  {
    no: "01",
    title: "Share your idea",
    text: "Send your video details and references.",
    icon: Send,
  },
  {
    no: "02",
    title: "Concept & research",
    text: "I work out the angle and cover concept.",
    icon: Lightbulb,
  },
  {
    no: "03",
    title: "Design & creation",
    text: "I design and build your thumbnail.",
    icon: PenTool,
  },
  {
    no: "04",
    title: "Final delivery",
    text: "You review it, I refine it, then you get the final file.",
    icon: PackageCheck,
  },
];

const WAVE =
  "M 125 60 C 208 8, 292 8, 375 60 C 458 112, 542 112, 625 60 C 708 8, 792 8, 875 60";

const waveY = (x: number) => 60 - 42 * Math.sin((Math.PI * (x - 125)) / 250);

export default function InkProcess() {
  const boardRef = useRef<HTMLDivElement>(null);
  const waveRef = useRef<SVGSVGElement>(null);
  const penRef = useRef<HTMLDivElement>(null);
  const clipRef = useRef<SVGRectElement>(null);
  const reduce = useReducedMotion() === true;
  const [active, setActive] = useState(0);

  const { scrollYProgress } = useScroll({ target: boardRef, offset: ["start 82%", "end 58%"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 90, damping: 22, mass: 0.4 });
  const penTop = useTransform(smooth, [0, 1], ["0%", "100%"]);
  const vClip = useTransform(smooth, (value) => {
    const v = Math.min(1, Math.max(0, value));
    return `inset(0 0 ${(1 - v) * 100}% 0)`;
  });

  const placePen = useCallback((raw: number) => {
    const pen = penRef.current;
    const board = boardRef.current;
    if (!pen || !board) return;
    const v = Math.min(1, Math.max(0, raw));
    const x = 125 + v * 750;
    const y = waveY(x);
    const w = waveRef.current?.getBoundingClientRect().width || 800;
    const slopeUser = -42 * Math.cos((Math.PI * (x - 125)) / 250) * (Math.PI / 250);
    const slopePx = slopeUser * (1000 / w);
    const deg = (Math.atan(slopePx) * 180) / Math.PI;
    pen.style.left = `${(x / 1000) * 100}%`;
    pen.style.top = `${y}px`;
    pen.style.transform = `translate(-50%, -50%) rotate(${deg}deg)`;
    pen.style.opacity = v <= 0.001 ? "0" : "1";
    board.style.setProperty("--pen-x", `${(x / 1000) * 100}%`);
    clipRef.current?.setAttribute("width", String(v <= 0.001 ? 0 : x + 28));
  }, []);

  useMotionValueEvent(smooth, "change", (value) => {
    const clamped = Math.min(1, Math.max(0, value));
    if (!reduce) placePen(clamped);
    const next = Math.min(STEPS.length - 1, Math.round(clamped * (STEPS.length - 1)));
    setActive((prev) => (prev === next ? prev : next));
  });

  useEffect(() => {
    if (reduce) {
      setActive(STEPS.length - 1);
      return;
    }
    const onResize = () => placePen(smooth.get());
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [reduce, placePen, smooth]);

  return (
    <section className={`${ink.section} ${styles.section}`} id="process" data-zone data-cam-section="process" aria-label="How it works">
      <div className={ink.container}>
        <div className={styles.head} data-cam-parallax="mid">
          <InkTitle text="Great Thumbnails." accent="Made Simple." />
          <p className={styles.sub}>
            Just 4 simple steps from idea to delivery.
            <span className={styles.subPill}>
              <Clock size={13} strokeWidth={2.2} aria-hidden="true" />
              Delivered in 48 hours, sketch to final file
            </span>
          </p>
        </div>

        <div ref={boardRef} className={styles.board} data-cam-parallax="far">
          <span className={styles.spotlight} aria-hidden="true" />

          <svg
            ref={waveRef}
            className={styles.wave}
            viewBox="0 0 1000 120"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="process-holo" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#7cecff" />
                <stop offset="48%" stopColor="#9c8cff" />
                <stop offset="100%" stopColor="#ff7be2" />
              </linearGradient>
              <clipPath id="process-wave-clip">
                <rect ref={clipRef} x="0" y="0" width={reduce ? 1000 : 0} height="120" />
              </clipPath>
            </defs>
            <path className={styles.waveGhost} d={WAVE} />
            <g clipPath="url(#process-wave-clip)">
              <path className={styles.waveGlow} d={WAVE} />
              <path className={styles.waveLive} d={WAVE} />
            </g>
          </svg>

          {reduce ? null : (
            <div className={styles.penLayer} aria-hidden="true">
              <div ref={penRef} className={styles.pen}>
                <span className={styles.penHalo} />
                <span className={styles.beamRing} />
                <span className={styles.beamCore} />
              </div>
            </div>
          )}

          <div className={styles.vline} aria-hidden="true">
            <motion.span
              className={styles.vlineLive}
              style={{ clipPath: reduce ? "inset(0 0 0% 0)" : vClip }}
            />
            {reduce ? null : (
              <motion.span className={styles.vpen} style={{ top: penTop }}>
                <span className={styles.vpenDot} />
              </motion.span>
            )}
          </div>

          <ol className={styles.stations} data-cam-group>
            {STEPS.map((step, i) => {
              const Icon = step.icon;
              const up = i % 2 === 0;
              const state = reduce || active > i ? "done" : active === i ? "on" : "todo";

              const copy = (
                <div className={styles.copy}>
                  <span className={styles.stepNo}>{step.no}</span>
                  <h3 className={styles.stepTitle}>{step.title}</h3>
                  <p className={styles.stepText}>{step.text}</p>
                </div>
              );

              return (
                <li
                  key={step.no}
                  className={`${styles.station} ${up ? styles.up : styles.down}`}
                  data-state={state}
                  data-cam-focus="step"
                  data-cam-magnetic="0.22"
                >
                  <div className={styles.top}>{up ? copy : null}</div>
                  <div className={styles.nodeRow}>
                    <span className={styles.nodeGlow} aria-hidden="true" />
                    <span className={styles.node}>
                      <Icon size={28} strokeWidth={1.9} aria-hidden="true" />
                    </span>
                    <span className={styles.nodePing} aria-hidden="true" />
                  </div>
                  <div className={styles.bottom}>{up ? null : copy}</div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
