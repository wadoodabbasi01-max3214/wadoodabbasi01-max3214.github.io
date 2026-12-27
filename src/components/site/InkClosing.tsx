"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { ArrowUp, ArrowUpRight, RotateCcw } from "lucide-react";
import type { Settings } from "@/lib/types";
import { NAV_LINKS } from "@/lib/nav";
import { INTRO_REPLAY_EVENT } from "@/lib/intro";
import ink from "./ink.module.css";
import InkButton from "./InkButton";
import styles from "./inkClosing.module.css";

export default function InkClosing({ settings }: { settings: Settings }) {
  const [year, setYear] = useState(2026);
  const [visible, setVisible] = useState(false);
  const closingRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  useEffect(() => {
    const el = closingRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: "120px 0px", threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const replay = () => {
    window.dispatchEvent(new Event(INTRO_REPLAY_EVENT));
  };

  const name = settings.siteName || "Thumbforge";
  const letters = `${name.toUpperCase()}.`.split("");

  const ticker = ["Covers that get clicked", "Real videos", name];

  return (
    <footer
      ref={closingRef}
      className={styles.closing}
      id="closing"
      data-zone
      data-cam-section="closing"
      data-visible={visible ? "true" : "false"}
      aria-label="Site footer"
    >
      <span className={styles.glow} data-cam-parallax="far" aria-hidden="true" />
      <div className={styles.marquee} aria-hidden="true">
        <div className={styles.marqueeSet}>
          {ticker.map((word, wi) => (
            <span key={word} className={styles.marqueeItem}>
              <span className={styles.marqueeWord}>
                {word.split("").map((ch, ci) => (
                  <span
                    key={ci}
                    className={styles.marqueeChar}
                    style={{ animationDelay: `${(wi * 0.9 + ci * 0.06).toFixed(2)}s` }}
                  >
                    {ch === " " ? "\u00A0" : ch}
                  </span>
                ))}
              </span>
              <svg className={styles.marqueeStar} viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 1 L14.4 9.6 L23 12 L14.4 14.4 L12 23 L9.6 14.4 L1 12 L9.6 9.6 Z" />
              </svg>
            </span>
          ))}
        </div>
      </div>

      <div className={`${ink.container} ${styles.inner}`}>
        <div className={styles.top}>
          <div className={styles.lead}>
            <h2 className={styles.claim} data-cam-parallax="mid" data-cam-focus="heading">
              <motion.span
                className={styles.claimLine}
                initial={reduce ? false : { opacity: 0, scale: 0.94 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              >
                Good covers
              </motion.span>
              <motion.span
                className={styles.claimLine}
                initial={reduce ? false : { opacity: 0, scale: 0.94 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              >
                get <em>clicked.</em>
              </motion.span>
            </h2>
            <div className={styles.actions}>
              <InkButton href="#work" variant="accent" size="lg">
                See the portfolio
                <ArrowUpRight size={17} aria-hidden="true" />
              </InkButton>
              <button
                type="button"
                className={styles.replay}
                onClick={replay}
                data-cam-focus="cta"
                data-cam-magnetic="0.7"
              >
                <RotateCcw size={14} aria-hidden="true" />
                Replay intro
              </button>
            </div>
          </div>

          <p className={styles.wordmark} aria-label={`${name}.`}>
            {letters.map((ch, i) => (
              <motion.span
                key={`${ch}-${i}`}
                className={styles.letter}
                aria-hidden="true"
                initial={reduce ? false : { y: "110%", rotate: 8, opacity: 0 }}
                whileInView={{ y: "0%", rotate: 0, opacity: 1 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.6, delay: i * 0.045, ease: [0.2, 0.8, 0.2, 1] }}
              >
                {ch}
              </motion.span>
            ))}
          </p>
        </div>
      </div>

      <div className={styles.bar}>
        <div className={`${ink.container} ${styles.barInner}`}>
          <span className={styles.copyLine}>
            © {year} {name}
          </span>
          <nav className={styles.links} aria-label="Footer">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className={styles.link}
                data-cam-focus="nav"
                data-cam-magnetic="0.45"
              >
                {link.label}
              </a>
            ))}
            <a
              href="#top"
              className={styles.link}
              data-cam-focus="nav"
              data-cam-magnetic="0.45"
            >
              <ArrowUp size={14} aria-hidden="true" />
              Back to top
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
