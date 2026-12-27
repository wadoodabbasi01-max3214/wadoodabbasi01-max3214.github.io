"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { MoveRight } from "lucide-react";
import forge from "./forge.module.css";
import styles from "./process.module.css";

const STEPS = [
  { title: "The brief", text: "You send the title and the goal. One message is enough.", tag: "Day 1" },
  { title: "The angle", text: "I find the one idea that makes people stop. Or two.", tag: "Day 1" },
  { title: "The sketch", text: "Rough concepts first: layout, colour, face, tension.", tag: "Day 2" },
  { title: "The polish", text: "Lighting, contrast and real texture. Built to read at any size.", tag: "Day 3" },
  { title: "The handoff", text: "Final files, A/B variants and a short note on why it works.", tag: "Day 4" },
];

export default function ProcessRail({ images }: { images: string[] }) {
  const outerRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [wide, setWide] = useState(false);
  const [travel, setTravel] = useState(0);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 821px)");
    const apply = () => setWide(mq.matches && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    if (!wide) {
      setTravel(0);
      return;
    }
    const measure = () => {
      const track = trackRef.current;
      if (!track) return;
      setTravel(Math.max(0, track.scrollWidth - window.innerWidth));
    };
    measure();
    window.addEventListener("resize", measure);
    const t = window.setTimeout(measure, 400);
    return () => {
      window.removeEventListener("resize", measure);
      window.clearTimeout(t);
    };
  }, [wide]);

  const { scrollYProgress } = useScroll({ target: outerRef, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0.04, 0.96], [0, -travel]);
  const railProgress = useTransform(scrollYProgress, [0.04, 0.96], [0, 1]);
  const fill0 = useTransform(railProgress, [0, 0.2], [0, 1]);
  const fill1 = useTransform(railProgress, [0.2, 0.4], [0, 1]);
  const fill2 = useTransform(railProgress, [0.4, 0.6], [0, 1]);
  const fill3 = useTransform(railProgress, [0.6, 0.8], [0, 1]);
  const fill4 = useTransform(railProgress, [0.8, 1], [0, 1]);
  const fills = [fill0, fill1, fill2, fill3, fill4];

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const p = Math.min(1, Math.max(0, (v - 0.04) / 0.92));
    const next = Math.min(STEPS.length - 1, Math.floor(p * STEPS.length));
    setActive(next);
  });

  const stepImage = (i: number) => images[i % Math.max(1, images.length)] || "";

  return (
    <section ref={outerRef} className={styles.outer} id="process" data-zone>
      <div className={styles.sticky}>
        <motion.div ref={trackRef} className={styles.track} style={wide ? { x } : undefined}>
          <div className={styles.intro}>
            <span className={forge.eyebrow}>
              <span className={forge.eyebrowNo}>03</span> The process
            </span>
            <h2 className={forge.title}>
              Title to click, <span className={forge.accent}>in five moves.</span>
            </h2>
            <span className={styles.introHint}>
              Scroll to move <MoveRight size={14} aria-hidden="true" />
            </span>
          </div>

          {STEPS.map((step, i) => (
            <motion.article
              key={step.title}
              className={styles.panel}
              initial={wide ? { opacity: 0.35, y: 40 } : { opacity: 0, y: 30 }}
              whileInView={wide ? undefined : { opacity: 1, y: 0 }}
              animate={wide ? { opacity: active === i ? 1 : 0.55, y: 0 } : undefined}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className={styles.stepNo}>{String(i + 1).padStart(2, "0")}</span>
              <div className={styles.panelBody}>
                <div className={styles.stepCopy}>
                  <h3 className={styles.stepTitle}>{step.title}</h3>
                  <p className={styles.stepText}>{step.text}</p>
                </div>
                <div className={styles.frame}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={stepImage(i * 7 + 3)} alt="" loading="lazy" decoding="async" draggable={false} />
                  <span className={styles.frameGlow} aria-hidden="true" />
                  <span className={styles.frameTag}>{step.tag}</span>
                </div>
              </div>
            </motion.article>
          ))}
        </motion.div>

        <div className={styles.rail} aria-hidden="true">
          <div className={styles.railBars}>
            {STEPS.map((step, i) => (
              <span key={step.title} className={styles.railBar}>
                <motion.span
                  className={styles.railFill}
                  style={wide ? { scaleX: fills[i] } : undefined}
                />
              </span>
            ))}
          </div>
          <span className={styles.railNow}>
            <span>{String(active + 1).padStart(2, "0")}</span> / {String(STEPS.length).padStart(2, "0")}
          </span>
        </div>
      </div>
    </section>
  );
}
