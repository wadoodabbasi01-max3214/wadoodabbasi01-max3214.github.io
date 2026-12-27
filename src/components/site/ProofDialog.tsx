"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BadgeCheck, ChevronLeft, ChevronRight, ExternalLink, Play, TrendingUp, X } from "lucide-react";
import type { YoutubeItem } from "@/lib/types";
import { formatCtr, formatViewCount, youtubeEmbedUrl, youtubeVideoId } from "@/lib/youtube";
import { cx } from "@/lib/utils";
import SiteImage from "./SiteImage";
import styles from "./proof.module.css";

const EASE = [0.22, 1, 0.36, 1] as const;

export default function ProofDialog({
  item,
  onClose,
  onPrev,
  onNext,
}: {
  item: YoutubeItem | null;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const reduce = useReducedMotion();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const open = Boolean(item);

  useEffect(() => {
    if (!open) return;
    const main = document.querySelector<HTMLElement>("main#top");
    const site = main?.parentElement;
    if (!site) return;
    const behind = Array.from(site.querySelectorAll<HTMLElement>(":scope > header, :scope > main, :scope > footer"));
    const saved = behind.map((el) => ({
      el,
      aria: el.getAttribute("aria-hidden"),
      inert: el.hasAttribute("inert"),
      visibility: el.style.visibility,
    }));
    behind.forEach((el) => {
      el.setAttribute("aria-hidden", "true");
      el.setAttribute("inert", "");
      el.style.visibility = "hidden";
    });
    return () => {
      saved.forEach(({ el, aria, inert, visibility }) => {
        if (aria === null) el.removeAttribute("aria-hidden");
        else el.setAttribute("aria-hidden", aria);
        if (!inert) el.removeAttribute("inert");
        el.style.visibility = visibility;
      });
    };
  }, [open]);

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
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>("button, a[href], iframe, [tabindex]:not([tabindex='-1'])"),
        ).filter((node) => !node.hasAttribute("disabled"));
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

  const hasVideo = Boolean(item?.videoUrl);
  const watchHref = item
    ? item.videoUrl
      ? item.videoUrl
      : `https://www.youtube.com/results?search_query=${encodeURIComponent([item.title, item.channel].filter(Boolean).join(" "))}`
    : "";
  const embed = item ? youtubeEmbedUrl(item.videoUrl) : null;
  const videoId = item ? youtubeVideoId(item.videoUrl) : null;
  const liveImage = item ? item.liveImage || (videoId ? `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg` : "") : "";
  const fallbackImages = item
    ? [videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : "", item.image].filter(
        (src): src is string => Boolean(src) && src !== liveImage,
      )
    : [];

  const dialog = (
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
            aria-labelledby="yt-dialog-title"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 26, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.32, ease: EASE }}
          >
            <div className={styles.dialogMedia}>
              {hasVideo && embed ? (
                <iframe
                  src={`${embed}?autoplay=1&rel=0`}
                  title={item.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              ) : (
                <SiteImage
                  src={liveImage || item.image}
                  fallbackSrc={fallbackImages}
                  alt={item.title}
                  eager
                  fallbackText={item.title}
                  className={styles.dialogImage}
                />
              )}
              <span className={styles.dialogCtr}>
                <TrendingUp size={13} aria-hidden="true" />
                {formatCtr(item.ctr)} CTR
              </span>
            </div>

            <div className={styles.dialogBody}>
              <h3 id="yt-dialog-title" className={styles.dialogTitle}>
                {item.title}
              </h3>
              <p className={styles.dialogMeta}>
                <span className={styles.dialogChannel}>
                  {item.channel || "Thumbforge"}
                  <BadgeCheck size={15} aria-hidden="true" />
                </span>
                <span>{item.published}</span>
                {item.duration ? <span>{item.duration}</span> : null}
              </p>

              <dl className={styles.dialogStats}>
                <div>
                  <dd>{formatViewCount(item.views)}</dd>
                  <dt>Views</dt>
                </div>
                <div>
                  <dd>{formatCtr(item.ctr)}</dd>
                  <dt>Click-through</dt>
                </div>
                <div>
                  <dd>{formatViewCount(item.likes)}</dd>
                  <dt>Likes</dt>
                </div>
              </dl>

              <div className={styles.dialogActions}>
                <a href={watchHref} target="_blank" rel="noopener noreferrer" className={cx(styles.dialogLink)}>
                  <Play size={15} aria-hidden="true" />
                  Open on YouTube
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              </div>
            </div>

            <button ref={closeRef} type="button" className={styles.dialogClose} onClick={onClose} aria-label="Close video preview">
              <X size={20} aria-hidden="true" />
            </button>
            <button type="button" className={cx(styles.dialogNav, styles.dialogPrev)} onClick={onPrev} aria-label="Previous video">
              <ChevronLeft size={22} aria-hidden="true" />
            </button>
            <button type="button" className={cx(styles.dialogNav, styles.dialogNext)} onClick={onNext} aria-label="Next video">
              <ChevronRight size={22} aria-hidden="true" />
            </button>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );

  return typeof document === "undefined" ? dialog : createPortal(dialog, document.body);
}
