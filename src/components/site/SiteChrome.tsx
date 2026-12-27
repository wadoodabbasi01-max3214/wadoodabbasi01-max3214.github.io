"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { NAV_LINKS } from "@/lib/nav";
import { subscribeScroll } from "@/lib/scroll";
import BrandMark from "@/components/BrandMark";
import styles from "./forge.module.css";

export default function SiteChrome() {
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const barRef = useRef<HTMLSpanElement>(null);
  const lastY = useRef(0);

  useEffect(() => {
    const unsub = subscribeScroll((s) => {
      if (barRef.current) barRef.current.style.transform = `scaleX(${s.progress})`;
      const y = s.y;
      setSolid(y > 24);
      if (open) return;
      const delta = y - lastY.current;
      if (y < 120) setHidden(false);
      else if (delta > 6) setHidden(true);
      else if (delta < -6) setHidden(false);
      lastY.current = y;
    });
    return unsub;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 981px)");
    const onChange = () => {
      if (mq.matches) setOpen(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <header
        className={`${styles.header} ${hidden && !open ? styles.headerHidden : ""} ${solid ? styles.headerSolid : ""}`}
      >
        <div className={styles.bar}>
          <a href="#top" className={styles.barBrand} onClick={close} aria-label="Thumbforge home">
            <span className={styles.brandMark}>
              <BrandMark />
            </span>
            Thumbforge
          </a>

          <nav className={styles.nav} aria-label="Main">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} className={styles.navLink}>
                {link.label}
              </a>
            ))}
          </nav>

          <div className={styles.headerActions}>
            <a href="#work" className={styles.headerCta}>
              See work
              <ArrowUpRight size={15} aria-hidden="true" />
            </a>
            <button
              type="button"
              className={styles.menuBtn}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="forge-sheet"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>
          </div>

          <span className={styles.progress} ref={barRef} aria-hidden="true" />
        </div>
      </header>

      <div
        id="forge-sheet"
        className={`${styles.sheet} ${open ? styles.sheetOpen : ""}`}
        aria-hidden={!open}
        inert={open ? undefined : true}
      >
        <button type="button" className={styles.sheetClose} onClick={close} aria-label="Close menu">
          <X size={20} aria-hidden="true" />
        </button>
        <nav className={styles.sheetNav} aria-label="Menu">
          <a href="#top" className={styles.sheetLink} onClick={close}>
            Home
            <span className={styles.sheetLinkNo}>00</span>
          </a>
          {NAV_LINKS.map((link, i) => (
            <a key={link.href} href={link.href} className={styles.sheetLink} onClick={close}>
              {link.label}
              <span className={styles.sheetLinkNo}>{String(i + 1).padStart(2, "0")}</span>
            </a>
          ))}
        </nav>
        <div className={styles.sheetFoot}>
          <span>Thumbnails that stop the scroll.</span>
          <a href="#work" className={`${styles.btn} ${styles.btnPrimary}`} onClick={close}>
            See work
          </a>
        </div>
      </div>
    </>
  );
}
