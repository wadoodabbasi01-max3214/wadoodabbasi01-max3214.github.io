"use client";

import { useEffect, useRef, useState } from "react";
import { NAV_LINKS } from "@/lib/nav";
import { subscribeScroll } from "@/lib/scroll";
import styles from "./risoRail.module.css";

export default function RisoRail() {
  const [zone, setZone] = useState(0);
  const [atEnd, setAtEnd] = useState(false);
  const fillRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const closing = document.getElementById("closing");
    if (!closing || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      setAtEnd(entries.some((entry) => entry.isIntersecting));
    }, { rootMargin: "0px 0px -35% 0px" });
    io.observe(closing);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    return subscribeScroll((s) => {
      setZone((prev) => (prev === s.zone ? prev : s.zone));
      const p = s.zone <= 0 ? 0 : s.zone > NAV_LINKS.length ? 1 : (s.zone - 1 + s.zoneT) / NAV_LINKS.length;
      if (fillRef.current) {
        fillRef.current.style.transform = `scaleY(${Math.max(0, Math.min(1, p)).toFixed(4)})`;
      }
    });
  }, []);

  return (
    <nav className={`${styles.rail} ${atEnd ? styles.railHidden : ""}`} aria-label="Chapters" aria-hidden={atEnd || undefined}>
      <ol className={styles.list}>
        {NAV_LINKS.map((link, i) => {
          const active = zone === i + 1;
          const passed = zone > i + 1;
          return (
            <li key={link.id} className={styles.cell}>
              <a
                href={link.href}
                className={`${styles.item} ${active ? styles.active : ""} ${passed ? styles.passed : ""}`}
                aria-label={link.label}
                aria-current={active ? "location" : undefined}
              >
                <span className={styles.num}>{String(i + 1).padStart(2, "0")}</span>
                <span className={styles.dot} aria-hidden="true" />
              </a>
            </li>
          );
        })}
      </ol>
      <span className={styles.track} aria-hidden="true">
        <span ref={fillRef} className={styles.fill} />
      </span>
    </nav>
  );
}
