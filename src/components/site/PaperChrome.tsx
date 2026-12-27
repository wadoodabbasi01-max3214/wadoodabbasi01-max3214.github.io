"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { ArrowUpRight, Menu, X } from "lucide-react";
import type { Settings } from "@/lib/types";
import { NAV_LINKS } from "@/lib/nav";
import { lockScroll } from "@/lib/scrollLock";
import InkButton from "./InkButton";
import ink from "./ink.module.css";
import styles from "./paperChrome.module.css";

export default function PaperChrome({ settings }: { settings: Settings }) {
  const [solid, setSolid] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoBroken, setLogoBroken] = useState(false);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 32, mass: 0.35 });

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 14);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth > 900) setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    return lockScroll();
  }, [menuOpen]);

  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const name = settings.siteName || "Thumbforge";
  const showLogo = Boolean(settings.logo) && !logoBroken;

  return (
    <header className={`${styles.header} ${solid || menuOpen ? styles.solid : ""}`}>
      <div className={styles.bar}>
        <a className={styles.brand} href="#top" data-brand aria-label={`${name} home`} data-cam-magnetic="0.4">
          <span className={styles.logo} data-brand-logo>
            {showLogo ? (
              <img src={settings.logo} alt="" width={40} height={40} onError={() => setLogoBroken(true)} />
            ) : (
              <span className={styles.initial}>{name.slice(0, 1).toUpperCase()}</span>
            )}
          </span>
          <span className={styles.brandName}>{name}</span>
        </a>

        <nav className={styles.nav} aria-label="Main">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} className={styles.link}>
              {link.label}
            </a>
          ))}
        </nav>

        <div className={styles.actions}>
          <InkButton href="#work" size="sm" variant="accent" className={styles.cta}>
            See the work
            <ArrowUpRight size={15} aria-hidden="true" />
          </InkButton>
          <button
            type="button"
            className={styles.menuBtn}
            aria-expanded={menuOpen}
            aria-controls="paper-menu"
            onClick={() => setMenuOpen((v) => !v)}
            data-cam-magnetic="0.45"
          >
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            <span className={ink.srOnly}>{menuOpen ? "Close menu" : "Open menu"}</span>
          </button>
        </div>
      </div>

      <motion.span className={styles.progress} style={{ scaleX }} aria-hidden="true" />

      <AnimatePresence>
        {menuOpen ? (
          <motion.button
            key="scrim"
            type="button"
            tabIndex={-1}
            aria-label="Close menu"
            className={styles.scrim}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeMenu}
          />
        ) : null}
        {menuOpen ? (
          <motion.div
            key="sheet"
            id="paper-menu"
            className={styles.sheet}
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            <nav aria-label="Menu">
              {NAV_LINKS.map((link, i) => (
                <a
                  key={link.href}
                  href={link.href}
                  className={styles.sheetLink}
                  onClick={closeMenu}
                  data-cam-focus="nav"
                  data-cam-magnetic="0.45"
                >
                  <span className={styles.sheetNo} aria-hidden="true">
                    0{i + 1}
                  </span>
                  {link.label}
                </a>
              ))}
            </nav>
            <InkButton
              href="#work"
              size="lg"
              onClick={closeMenu}
              className={styles.sheetCta}
            >
              See the work
              <ArrowUpRight size={16} aria-hidden="true" />
            </InkButton>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
