"use client";

import { Asterisk } from "lucide-react";
import styles from "./risoTicker.module.css";

const LINES = [
  "Thumbnails that stop the scroll",
  "3000+ made",
  "Two angles, every time",
  "A/B ready",
  "100+ in the portfolio",
];

export default function RisoTicker() {
  return (
    <section className={styles.ticker} aria-label="Thumbforge in short">
      <div className={styles.band}>
        <div className={styles.sheen} aria-hidden="true" />
        <ul className={styles.row}>
          {LINES.map((line, i) => (
            <li key={line} className={styles.item}>
              <span className={i % 2 === 0 ? styles.roman : styles.italic}>{line}</span>
              <Asterisk className={styles.star} size={18} strokeWidth={2.6} aria-hidden="true" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
