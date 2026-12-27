"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, ChevronLeft, ChevronRight, Clock, Eye, Heart, Play, TrendingUp, X } from "lucide-react";
import type { YoutubeItem } from "@/lib/types";
import { formatCtr, formatViewCount, youtubeEmbedUrl, youtubeVideoId } from "@/lib/youtube";
import { lockScroll } from "@/lib/scrollLock";
import SiteImage from "./SiteImage";
import InkButton from "./InkButton";
import styles from "./inkProof.module.css";

export default function InkProofDialog({
  items,
  index,
  onClose,
  onStep,
}: {
  items: YoutubeItem[];
  index: number;
  onClose: () => void;
  onStep: (delta: number) => void;
}) {
  const item = items[index];
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);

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
        const nodes = Array.from(root.querySelectorAll<HTMLElement>("button, a[href]")).filter((n) => !n.hasAttribute("disabled"));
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

  useEffect(() => lockScroll(), []);

  if (!item) return null;

  const videoId = youtubeVideoId(item.videoUrl);
  const liveImage = item.liveImage || (videoId ? `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg` : "");
  const fallbacks = [videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : "", item.image].filter(
    (src): src is string => Boolean(src) && src !== liveImage,
  );
  const embed = youtubeEmbedUrl(item.videoUrl);
  const watchHref = item.videoUrl
    ? item.videoUrl
    : `https://www.youtube.com/results?search_query=${encodeURIComponent([item.title, item.channel].filter(Boolean).join(" "))}`;

  return (
    <motion.div
      className={styles.backdrop}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
      role="presentation"
    >
      <motion.div
        ref={dialogRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-label={item.title}
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 14, scale: 0.98 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => {
          const t = e.touches[0];
          swipe.current = t ? { x: t.clientX, y: t.clientY } : null;
        }}
        onTouchEnd={(e) => {
          const start = swipe.current;
          swipe.current = null;
          const t = e.changedTouches[0];
          if (!start || !t) return;
          const dx = t.clientX - start.x;
          const dy = t.clientY - start.y;
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) onStep(dx < 0 ? 1 : -1);
        }}
      >
        <div className={styles.dialogMedia}>
          {embed ? (
            <iframe
              className={styles.frameEmbed}
              src={embed}
              title={item.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <>
              <SiteImage
                src={liveImage || item.image}
                fallbackSrc={fallbacks}
                alt={item.title}
                fallbackText={item.title}
                className={styles.dialogThumb}
                eager
              />
              <span className={styles.dialogPlay} aria-hidden="true">
                <Play size={26} fill="currentColor" />
              </span>
            </>
          )}
          <button ref={closeRef} type="button" className={styles.close} onClick={onClose} aria-label="Close video">
            <X size={20} aria-hidden="true" />
          </button>
          <button type="button" className={`${styles.navBtn} ${styles.navPrev}`} onClick={() => onStep(-1)} aria-label="Previous video">
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <button type="button" className={`${styles.navBtn} ${styles.navNext}`} onClick={() => onStep(1)} aria-label="Next video">
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>

        <div className={styles.dialogBody}>
          <div className={styles.dialogHead}>
            <span className={styles.dialogChannel}>
              <span className={styles.avatar} aria-hidden="true">
                {(item.channel || "T").slice(0, 1).toUpperCase()}
              </span>
              {item.channel || "Thumbforge"}
            </span>
            <h3 className={styles.dialogTitle}>{item.title}</h3>
            <span className={styles.dialogSub}>
              {item.published} · {item.category}
            </span>
          </div>

          <div className={styles.statGrid}>
            <div className={styles.statBox}>
              <Eye size={15} aria-hidden="true" />
              <span className={styles.statVal}>{formatViewCount(item.views)}</span>
              <span className={styles.statKey}>Views</span>
            </div>
            <div className={`${styles.statBox} ${styles.statHot}`}>
              <TrendingUp size={15} aria-hidden="true" />
              <span className={styles.statVal}>{formatCtr(item.ctr)}</span>
              <span className={styles.statKey}>CTR</span>
            </div>
            <div className={styles.statBox}>
              <Heart size={15} aria-hidden="true" />
              <span className={styles.statVal}>{formatViewCount(item.likes)}</span>
              <span className={styles.statKey}>Likes</span>
            </div>
            <div className={styles.statBox}>
              <Clock size={15} aria-hidden="true" />
              <span className={styles.statVal}>{item.duration || "—"}</span>
              <span className={styles.statKey}>Length</span>
            </div>
          </div>

          <div className={styles.dialogActions}>
            <InkButton href={watchHref} target="_blank" rel="noopener noreferrer">
              <Play size={15} fill="currentColor" aria-hidden="true" />
              {item.videoUrl ? "Open on YouTube" : "Find on YouTube"}
              <ArrowUpRight size={14} aria-hidden="true" />
            </InkButton>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
