"use client";

import { motion, useReducedMotion } from "framer-motion";
import forge from "./riso.module.css";
import styles from "./risoTitle.module.css";

export default function RisoTitle({
  text,
  accent,
  className,
}: {
  text: string;
  accent?: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const words = text.trim().split(/\s+/).filter(Boolean);
  const accentWords = (accent || "").trim().split(/\s+/).filter(Boolean);
  let step = 0;

  const mask = (word: string, key: string, accentWord: boolean) => {
    const delay = 0.04 * step++;
    return (
      <span key={key} className={`${styles.mask} ${accentWord ? forge.accent : ""}`}>
        <motion.span
          className={styles.word}
          initial={reduce ? false : { y: "112%" }}
          whileInView={{ y: "0%" }}
          viewport={{ once: true, margin: "0px 0px -10% 0px" }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay }}
        >
          {word}
        </motion.span>
      </span>
    );
  };

  return (
    <h2 className={`${forge.title} ${className || ""}`}>
      {words.map((word, i) => (
        <span key={`w-${word}-${i}`} className={styles.chunk}>
          {mask(word, `w-${word}-${i}`, false)}
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
      {accentWords.length ? " " : null}
      {accentWords.map((word, i) => (
        <span key={`a-${word}-${i}`} className={styles.chunk}>
          {mask(word, `a-${word}-${i}`, true)}
          {i < accentWords.length - 1 ? " " : null}
        </span>
      ))}
    </h2>
  );
}
