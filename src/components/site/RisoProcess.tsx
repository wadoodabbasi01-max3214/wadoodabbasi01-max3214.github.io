"use client";

import { useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { LucideIcon } from "lucide-react";
import { Brush, MessageSquare, Sparkles, Upload } from "lucide-react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import forge from "./riso.module.css";
import styles from "./risoProcess.module.css";
import RisoTitle from "./RisoTitle";
import BriefInfographic from "./BriefInfographic";

const BRIEF_POINTS = ["Pictures", "Title & Text", "Inspiration"];
const SKETCH_IMAGE = "/generated/process-sketch.jpg";

const STEPS: { title: string; text: string; tag: string; icon: LucideIcon }[] = [
  { title: "Brief", text: "Send the", tag: "Day 1", icon: MessageSquare },
  { title: "Sketch", text: "Rough drafts, fast.", tag: "Day 2", icon: Brush },
  { title: "Polish", text: "Light. Contrast. Texture.", tag: "Day 3", icon: Sparkles },
  { title: "Handoff", text: "Files, ready to post.", tag: "Day 4", icon: Upload },
];

const STEP_DEG = 360 / STEPS.length;

function CardBody({ index, image, images }: { index: number; image: string; images: string[] }) {
  const step = STEPS[index];
  const Icon = step.icon;
  return (
    <div className={styles.cardInner}>
      <div className={styles.cardTop}>
        <span className={styles.iconBadge} aria-hidden="true">
          <Icon size={24} strokeWidth={2.2} />
        </span>
        <span className={styles.stepMeta}>
          <span className={styles.stepNo}>{String(index + 1).padStart(2, "0")}</span>
          <span className={styles.stepTag}>{step.tag}</span>
        </span>
      </div>
      <h3 className={styles.stepTitle}>{step.title}</h3>
      {index === 0 ? (
        <div className={styles.briefBody}>
          <p className={styles.stepText}>{step.text}</p>
          <ul className={styles.briefList}>
            {BRIEF_POINTS.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>
      ) : (
        <p className={styles.stepText}>{step.text}</p>
      )}
      <div className={styles.frame} aria-hidden="true">
        {index === 0 ? (
          <BriefInfographic images={images} />
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={image} alt="" loading="lazy" decoding="async" draggable={false} />
        )}
      </div>
    </div>
  );
}

export default function RisoProcess({ images }: { images: string[] }) {
  const outerRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);

  const { scrollYProgress } = useScroll({ target: outerRef, offset: ["start start", "end end"] });
  const rawRotate = useTransform(scrollYProgress, [0.06, 0.94], [0, -(STEPS.length - 1) * STEP_DEG]);
  const rotate = useSpring(rawRotate, { stiffness: 140, damping: 26, mass: 0.6 });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const p = Math.min(1, Math.max(0, (v - 0.06) / 0.88));
    setActive(Math.min(STEPS.length - 1, Math.round(p * (STEPS.length - 1))));
  });

  const stepImage = (i: number) => {
    if (i === 0) return "";
    if (i === 1) return SKETCH_IMAGE;
    return images[(i - 1) * 6 + 4] || images[i % Math.max(1, images.length)] || "";
  };

  const goTo = (i: number) => {
    const el = outerRef.current;
    if (!el || reduce) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const p = 0.06 + (0.88 * i) / (STEPS.length - 1);
    window.scrollTo({ top: top + p * (el.offsetHeight - window.innerHeight), behavior: "smooth" });
  };

  const head = (
    <div className={`${styles.head} tfRise`}>
      <span className={forge.eyebrow}>
        <span className={forge.eyebrowNo}>03</span> The process
      </span>
      <RisoTitle text="From title," accent="to click." className={styles.introTitle} />
      <div className={styles.rail}>
        {STEPS.map((step, i) => (
          <button
            key={step.title}
            type="button"
            className={`${styles.railItem} ${active === i ? styles.railOn : ""}`}
            aria-current={active === i ? "step" : undefined}
            aria-label={`Go to step ${i + 1}: ${step.title}`}
            onClick={() => goTo(i)}
          >
            <span className={styles.railNo}>{String(i + 1).padStart(2, "0")}</span>
            <span className={styles.railName}>{step.title}</span>
            <span className={styles.railTag}>{step.tag}</span>
          </button>
        ))}
      </div>
    </div>
  );

  if (reduce) {
    return (
      <section ref={outerRef} className={`${styles.outer} ${styles.static} ${forge.onNight}`} id="process" data-zone>
        <div className={forge.container}>
          {head}
          <div className={styles.staticGrid}>
            {STEPS.map((step, i) => (
              <article key={step.title} className={`${styles.card} ${styles.cardOn}`}>
                <CardBody index={i} image={stepImage(i)} images={images} />
              </article>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section ref={outerRef} className={`${styles.outer} ${styles.wide} ${forge.onNight}`} id="process" data-zone>
      <div className={styles.sticky}>
        <div className={styles.grid}>
          {head}
          <div className={styles.scene}>
            <span className={styles.halo} aria-hidden="true" />
            <span className={styles.floor} aria-hidden="true" />
            <span className={styles.floorInner} aria-hidden="true" />
            <motion.div className={styles.wheel} style={{ rotateY: rotate }}>
              {STEPS.map((step, i) => {
                const gap = Math.abs(i - active);
                const far = Math.min(gap, STEPS.length - gap) > 1;
                return (
                  <article
                    key={step.title}
                    className={`${styles.card} ${active === i ? styles.cardOn : ""} ${far ? styles.cardFar : ""}`}
                    style={{ transform: `rotateY(${i * STEP_DEG}deg) translateZ(var(--r))` } as CSSProperties}
                    aria-current={active === i ? "step" : undefined}
                  >
                    <CardBody index={i} image={stepImage(i)} images={images} />
                  </article>
                );
              })}
            </motion.div>
            <span className={styles.counter} aria-hidden="true">
              <b>{String(active + 1).padStart(2, "0")}</b> / {String(STEPS.length).padStart(2, "0")}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
