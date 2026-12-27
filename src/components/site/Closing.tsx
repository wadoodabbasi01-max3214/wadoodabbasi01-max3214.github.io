"use client";

import { useEffect, useState } from "react";
import { ArrowRight, ArrowUp, RotateCcw } from "lucide-react";
import type { Settings } from "@/lib/types";
import { NAV_LINKS } from "@/lib/nav";
import { INTRO_REPLAY_EVENT } from "@/lib/intro";
import styles from "./forge.module.css";

export default function Closing({ settings }: { settings: Settings }) {
  const [year, setYear] = useState(2026);
  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  const replay = () => {
    window.dispatchEvent(new Event(INTRO_REPLAY_EVENT));
  };

  return (
    <footer className={styles.closing} id="closing" data-zone aria-label="Site footer">
      <span className={styles.closingScrim} aria-hidden="true" />
      <div className={styles.container}>
        <div className={styles.closingInner}>
          <span className={styles.closingKicker}>
            <span className={styles.liveDot} aria-hidden="true" />
            Ready when you are
          </span>
          <h2 className={styles.closingTitle}>
            Your next thumbnail
            <br />
            should <span className={styles.accent}>stop the scroll.</span>
          </h2>
          <div className={styles.closingActions}>
            <a href="#work" className={`${styles.btn} ${styles.btnPrimary}`}>
              See the portfolio
              <ArrowRight size={16} aria-hidden="true" />
            </a>
            <button type="button" className={`${styles.btn} ${styles.btnGhost}`} onClick={replay}>
              <RotateCcw size={15} aria-hidden="true" />
              Replay intro
            </button>
          </div>
        </div>

        <div className={styles.closingWord} aria-hidden="true">
          {settings.siteName.toUpperCase()}
          <span>.</span>
        </div>
      </div>

      <div className={styles.closingBar}>
        <div className={`${styles.container} ${styles.closingBarInner}`}>
          <span>
            © {year} {settings.siteName}. All thumbnails made by hand.
          </span>
          <nav className={styles.closingLinks} aria-label="Footer">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} className={styles.closingLink}>
                {link.label}
              </a>
            ))}
            <a href="#top" className={styles.closingLink}>
              <ArrowUp size={14} aria-hidden="true" />
              Back to top
            </a>
            <button type="button" className={styles.replayBtn} onClick={replay}>
              <RotateCcw size={13} aria-hidden="true" />
              Replay intro
            </button>
          </nav>
        </div>
      </div>
    </footer>
  );
}
