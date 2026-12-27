"use client";

import { useEffect, useState } from "react";
import { ArrowUp, ArrowUpRight, Asterisk, RotateCcw, Sparkles } from "lucide-react";
import type { Settings } from "@/lib/types";
import { NAV_LINKS } from "@/lib/nav";
import { INTRO_REPLAY_EVENT } from "@/lib/intro";
import forge from "./riso.module.css";
import styles from "./risoClosing.module.css";
import RisoTitle from "./RisoTitle";
import BriefForm from "./BriefForm";
import GlossButton from "./GlossButton";

export default function RisoClosing({ settings }: { settings: Settings }) {
  const [year, setYear] = useState(2026);
  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  const replay = () => {
    window.dispatchEvent(new Event(INTRO_REPLAY_EVENT));
  };

  return (
    <footer className={`${styles.closing} ${forge.onNight}`} id="closing" data-zone aria-label="Site footer">
      <span className={styles.scrim} aria-hidden="true" />
      <div className={`${forge.container} ${styles.inner}`}>
        <div className={styles.cta}>
          <div className={`${styles.ctaCopy} tfRise`}>
            <span className={forge.sticker}>
              <Sparkles size={12} aria-hidden="true" />
              Let&rsquo;s make yours
            </span>
            <RisoTitle text="Got a video?" accent="Let’s make it click." className={styles.title} />
            <div className={styles.actions}>
              <GlossButton href="#work" variant="glass" size="lg">
                See the portfolio
                <ArrowUpRight size={17} aria-hidden="true" />
              </GlossButton>
              <button type="button" className={styles.replayLink} onClick={replay}>
                <RotateCcw size={13} aria-hidden="true" />
                Replay intro
              </button>
            </div>
          </div>
          <div className={`${styles.formWrap} tfRise`}>
            <BriefForm />
          </div>
        </div>

        <div className={`${styles.wordRow} tfFade`}>
          <div className={styles.wordmark} aria-hidden="true">
            {settings.siteName.toUpperCase()}
            <span>.</span>
          </div>
          <p className={styles.wordNote}>
            Thumbnails made by hand
            <Asterisk size={13} aria-hidden="true" />
          </p>
        </div>
      </div>

      <div className={styles.bar}>
        <div className={`${forge.container} ${styles.barInner}`}>
          <span className={styles.copy}>
            © {year} {settings.siteName}.
          </span>
          <nav className={styles.links} aria-label="Footer">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} className={styles.link}>
                {link.label}
              </a>
            ))}
            <a href="#top" className={styles.link}>
              <ArrowUp size={14} aria-hidden="true" />
              Back to top
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
