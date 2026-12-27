"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, TrendingUp, X } from "lucide-react";
import type { WorkItem } from "@/lib/types";
import { cx } from "@/lib/utils";
import SiteImage from "./SiteImage";
import styles from "./work.module.css";

const EASE = [0.22, 1, 0.36, 1] as const;

export default function WorkDialog({
  item,
  index,
  total,
  onClose,
  onPrev,
  onNext,
}: {
  item: WorkItem | null;
  index: number;
  total: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const reduce = useReducedMotion();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!item) return;
    const previous = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => closeRef.current?.focus(), 40);

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        onPrev();
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        onNext();
        return;
      }
      if (event.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(dialogRef.current.querySelectorAll<HTMLElement>("button, a[href]")).filter(
          (node) => !node.hasAttribute("disabled"),
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      previous?.focus?.();
    };
  }, [item, onClose, onPrev, onNext]);

  return (
    <AnimatePresence>
      {item ? (
        <motion.div
          className={styles.overlay}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={dialogRef}
            className={styles.dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="work-dialog-title"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 26, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.32, ease: EASE }}
          >
            <div className={styles.dialogMedia}>
              <SiteImage src={item.image} alt={item.alt || item.title} eager fallbackText={item.title} className={styles.dialogImage} />
              <span className={styles.dialogCat}>{item.category}</span>
              {item.result ? (
                <span className={styles.dialogResult}>
                  <TrendingUp size={13} strokeWidth={2.4} aria-hidden="true" />
                  {item.result}
                </span>
              ) : null}
            </div>

            <div className={styles.dialogBody}>
              <p className={styles.dialogCount}>
                {index + 1} / {total}
              </p>
              <h3 id="work-dialog-title" className={styles.dialogTitle}>
                {item.title}
              </h3>
              {item.headline ? <p className={styles.dialogHeadline}>{item.headline}</p> : null}
              {item.description ? <p className={styles.dialogDesc}>{item.description}</p> : null}
            </div>

            <button ref={closeRef} type="button" className={styles.dialogClose} onClick={onClose} aria-label="Close thumbnail preview">
              <X size={18} aria-hidden="true" />
              <span>Close</span>
            </button>
            <button type="button" className={cx(styles.dialogNav, styles.dialogPrev)} onClick={onPrev} aria-label="Previous thumbnail">
              <ChevronLeft size={22} aria-hidden="true" />
            </button>
            <button type="button" className={cx(styles.dialogNav, styles.dialogNext)} onClick={onNext} aria-label="Next thumbnail">
              <ChevronRight size={22} aria-hidden="true" />
            </button>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
