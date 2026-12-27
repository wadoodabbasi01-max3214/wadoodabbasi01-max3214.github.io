"use client";

import { useEffect, useState } from "react";
import { NAV_LINKS } from "@/lib/nav";
import styles from "./chrome.module.css";

export function AmbientBackdrop() {
  return (
    <div className={styles.backdrop} aria-hidden="true">
      <span className={`${styles.blob} ${styles.blobA}`} />
      <span className={`${styles.blob} ${styles.blobB}`} />
      <span className={`${styles.blob} ${styles.blobC}`} />
      <span className={styles.grid} />
    </div>
  );
}

export function ScrollTrail() {
  const [active, setActive] = useState<string>("");

  useEffect(() => {
    const sections = NAV_LINKS.map((link) => document.getElementById(link.id)).filter(
      (node): node is HTMLElement => Boolean(node),
    );
    if (!sections.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-42% 0px -46% 0px", threshold: [0, 0.15, 0.4] },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return (
    <nav className={styles.trail} aria-label="Section shortcuts">
      {NAV_LINKS.map((link) => (
        <a
          key={link.id}
          href={link.href}
          className={`${styles.trailDot} ${active === link.id ? styles.trailDotActive : ""}`}
          aria-label={link.label}
          aria-current={active === link.id ? "true" : undefined}
        >
          <span className={styles.trailLabel} aria-hidden="true">
            {link.label}
          </span>
        </a>
      ))}
    </nav>
  );
}
