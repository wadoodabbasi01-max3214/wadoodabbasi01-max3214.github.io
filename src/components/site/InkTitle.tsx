"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useReducedMotion } from "@/lib/useReducedMotion";
import ink from "./ink.module.css";
import styles from "./inkTitle.module.css";

export default function InkTitle({
  text,
  accent,
  className,
}: {
  text: string;
  accent?: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLHeadingElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce) {
      setShown(true);
      return;
    }
    let done = false;
    const check = () => {
      if (done) return true;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight || 800;
      if (rect.top < vh * 0.94) {
        done = true;
        setShown(true);
        return true;
      }
      return false;
    };
    if (check()) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && check()) io.disconnect();
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.01 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduce]);

  const words = text.trim().split(/\s+/).filter(Boolean);
  const accentWords = (accent || "").trim().split(/\s+/).filter(Boolean);
  let step = 0;

  const mask = (word: string, key: string, accentWord: boolean) => {
    const delay = 0.045 * step++;
    return (
      <span key={key} className={`${styles.mask} ${accentWord ? ink.em : ""}`}>
        <motion.span
          className={styles.word}
          initial={false}
          animate={shown ? { y: "0%" } : { y: "108%" }}
          transition={reduce ? { duration: 0 } : { duration: 0.68, ease: [0.16, 1, 0.3, 1], delay }}
        >
          {word}
        </motion.span>
      </span>
    );
  };

  const total = words.length + accentWords.length;

  return (
    <h2 ref={ref} className={`${styles.title} ${className || ""}`}>
      {words.map((word, i) => (
        <Fragment key={`w-${word}-${i}`}>
          <span className={styles.chunk}>{mask(word, `w-${word}-${i}`, false)}</span>
          {i < total - 1 ? " " : null}
        </Fragment>
      ))}
      {accentWords.map((word, i) => (
        <Fragment key={`a-${word}-${i}`}>
          <span className={styles.chunk}>{mask(word, `a-${word}-${i}`, true)}</span>
          {words.length + i < total - 1 ? " " : null}
        </Fragment>
      ))}
    </h2>
  );
}
