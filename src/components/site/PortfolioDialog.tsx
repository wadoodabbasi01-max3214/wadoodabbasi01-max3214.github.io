"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from "lucide-react";
import type { WorkItem } from "@/lib/types";
import styles from "./work.module.css";

export default function PortfolioDialog({
  items,
  index,
  onClose,
  onStep,
}: {
  items: WorkItem[];
  index: number;
  onClose: () => void;
  onStep: (delta: number) => void;
}) {
  const item = items[index];
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
  }, [index]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      else if (event.key === "ArrowRight") onStep(1);
      else if (event.key === "ArrowLeft") onStep(-1);
      else if (event.key === "Tab") {
        const root = dialogRef.current;
        if (!root) return;
        const nodes = Array.from(root.querySelectorAll<HTMLElement>("button")).filter((n) => !n.hasAttribute("disabled"));
        if (!nodes.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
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
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, onStep]);

  useEffect(() => {
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, []);

  if (!item) return null;

  return (
    <motion.div
      className={styles.dialogBackdrop}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      onClick={onClose}
      role="presentation"
    >
      <motion.div
        ref={dialogRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-label={item.title}
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.dialogMedia}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.image} alt={item.alt || item.title} />
          <button ref={closeRef} type="button" className={styles.dialogClose} onClick={onClose} aria-label="Close preview">
            <X size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`${styles.dialogNav} ${styles.dialogPrev}`}
            onClick={() => onStep(-1)}
            aria-label="Previous thumbnail"
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`${styles.dialogNav} ${styles.dialogNext}`}
            onClick={() => onStep(1)}
            aria-label="Next thumbnail"
          >
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>

        <div className={styles.dialogBody}>
          <div>
            <h3 className={styles.dialogTitle}>{item.title}</h3>
            {item.description ? <p className={styles.dialogDesc}>{item.description}</p> : null}
          </div>
          <div className={styles.dialogTags}>
            <span className={styles.dialogTag}>
              {String(index + 1).padStart(2, "0")} / {items.length}
            </span>
            <span className={styles.dialogTag}>{item.category}</span>
            {item.result ? <span className={`${styles.dialogTag} ${styles.dialogTagHot}`}>{item.result}</span> : null}
            <span className={styles.dialogTag}>
              <ArrowUpRight size={12} aria-hidden="true" />
              {item.headline}
            </span>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
