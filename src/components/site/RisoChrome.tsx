"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { ArrowUpRight, Menu, X } from "lucide-react";
import type { Settings } from "@/lib/types";
import { NAV_LINKS } from "@/lib/nav";
import forge from "./riso.module.css";
import styles from "./risoChrome.module.css";
import GlossButton from "./GlossButton";

export default function RisoChrome({
  settings,
}: {
  settings: Pick<Settings, "siteName" | "logo">;
}) {
  const siteName = settings.siteName || "Thumbforge";
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 26, mass: 0.3 });

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <motion.div className={styles.progress} style={{ scaleX: progress }} aria-hidden="true" />
      <header className={`${styles.bar} ${solid ? styles.barSolid : ""}`}>
        <a href="#top" className={styles.brand} aria-label={`${siteName} — back to top`}>
          <span className={styles.brandMark} data-brand-logo aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={settings.logo} alt="" width={36} height={36} draggable={false} />
          </span>
          <span className={styles.brandName}>{siteName}</span>
        </a>

        <nav className={styles.nav} aria-label="Sections">
          {NAV_LINKS.map((link, i) => (
            <a key={link.href} href={link.href} className={styles.navLink}>
              <span className={styles.navNo} aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              {link.label}
            </a>
          ))}
        </nav>

        <div className={styles.right}>
          <GlossButton href="#work" className={styles.cta}>
            See the portfolio
            <ArrowUpRight size={16} aria-hidden="true" />
          </GlossButton>
          <button
            type="button"
            className={styles.menuBtn}
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="riso-menu"
            onClick={() => setOpen(true)}
          >
            <Menu size={20} aria-hidden="true" />
          </button>
        </div>
      </header>

      <AnimatePresence>
        {open ? (
          <motion.div
            id="riso-menu"
            className={`${styles.sheet} ${styles.sheetOpen}`}
            initial={{ opacity: 0, y: -18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -18 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
          >
            <div className={styles.sheetTop}>
              <span className={styles.sheetBrand}>
                <span className={styles.sheetBrandMark} aria-hidden="true">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={settings.logo} alt="" width={32} height={32} draggable={false} />
                </span>
                {siteName}
              </span>
              <button type="button" className={styles.closeBtn} aria-label="Close menu" onClick={close}>
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <nav className={styles.sheetNav} aria-label="Sections">
              {NAV_LINKS.map((link, i) => (
                <a key={link.href} href={link.href} className={styles.sheetLink} onClick={close}>
                  {link.label}
                  <span className={styles.sheetNo} aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </a>
              ))}
            </nav>
            <div className={styles.sheetFoot}>
              <GlossButton href="#work" className={styles.sheetCta} onClick={close}>
                See the portfolio
                <ArrowUpRight size={16} aria-hidden="true" />
              </GlossButton>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
