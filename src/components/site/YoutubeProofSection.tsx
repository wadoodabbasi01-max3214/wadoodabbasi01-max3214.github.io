"use client";

import { useCallback, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, BadgeCheck, BarChart3, Eye, Flame, Heart, Play, ThumbsUp, TrendingUp } from "lucide-react";
import type { YoutubeItem } from "@/lib/types";
import { formatCtr, formatViewCount } from "@/lib/youtube";
import SiteImage from "./SiteImage";
import ProofDialog from "./ProofDialog";
import shared from "./shared.module.css";
import styles from "./proof.module.css";

type SortKey = "views" | "ctr" | "likes";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "views", label: "Views" },
  { key: "ctr", label: "CTR" },
  { key: "likes", label: "Likes" },
];

const EASE = [0.22, 1, 0.36, 1] as const;

function avatarTint(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) % 360;
  return `hsl(${hash} 72% 44%)`;
}

export default function YoutubeProofSection({ youtube, siteName }: { youtube: YoutubeItem[]; siteName: string }) {
  const items = useMemo(() => youtube.filter((item) => item.visible !== false), [youtube]);
  const categories = useMemo(() => {
    const list = Array.from(new Set(items.map((item) => item.category).filter(Boolean)));
    return ["All", ...list];
  }, [items]);

  const [sort, setSort] = useState<SortKey>("views");
  const [topic, setTopic] = useState("All");
  const [activeId, setActiveId] = useState<string | null>(null);

  const list = useMemo(() => {
    const filtered = topic === "All" ? items : items.filter((item) => item.category === topic);
    return [...filtered].sort((a, b) => {
      if (sort === "ctr") return b.ctr - a.ctr;
      if (sort === "likes") return b.likes - a.likes;
      return b.views - a.views;
    });
  }, [items, sort, topic]);

  const activeIndex = activeId ? list.findIndex((item) => item.id === activeId) : -1;
  const activeItem = activeIndex >= 0 ? list[activeIndex] : null;

  const step = useCallback(
    (dir: number) => {
      if (!list.length) return;
      setActiveId((current) => {
        const i = current ? list.findIndex((item) => item.id === current) : 0;
        return list[(i + dir + list.length) % list.length].id;
      });
    },
    [list],
  );

  return (
    <section className={`${shared.section} ${styles.section}`} id="proof">
      <div className={shared.container}>
        <div className={`${shared.head} ${styles.headRow}`}>
          <div className={styles.headText}>
            <span className={shared.eyebrow}>
              <span className={shared.eyebrowNo}>04</span> Proof
            </span>
            <h2 className={shared.title}>
              Real videos. <span className={shared.titleAccent}>Real numbers.</span>
            </h2>
            <p className={shared.lead}>Sorted by what matters. Tap any card to open the video.</p>
          </div>

          <div className={styles.sort} role="tablist" aria-label="Sort proof videos">
            <span className={styles.sortLabel}>Sort</span>
            {SORTS.map((s) => (
              <button
                key={s.key}
                type="button"
                role="tab"
                aria-selected={sort === s.key}
                className={`${styles.sortBtn} ${sort === s.key ? styles.sortActive : ""}`}
                onClick={() => setSort(s.key)}
              >
                {s.key === "views" ? <Eye size={14} aria-hidden="true" /> : null}
                {s.key === "ctr" ? <TrendingUp size={14} aria-hidden="true" /> : null}
                {s.key === "likes" ? <Heart size={14} aria-hidden="true" /> : null}
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {items.length ? (
          <>
            <div className={styles.chips} role="tablist" aria-label="Filter proof videos by topic">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={topic === cat}
                  className={`${styles.chip} ${topic === cat ? styles.chipActive : ""}`}
                  onClick={() => setTopic(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            {list.length ? (
              <motion.div className={styles.grid} layout>
                <AnimatePresence mode="popLayout">
                  {list.map((item, i) => (
                    <motion.article
                      key={item.id}
                      className={styles.card}
                      layout
                      initial={{ opacity: 0, y: 24 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.4, ease: EASE, delay: Math.min(i * 0.03, 0.25) }}
                    >
                      <button
                        type="button"
                        className={styles.cardBtn}
                        onClick={() => setActiveId(item.id)}
                        aria-label={`Open ${item.title} by ${item.channel}`}
                      >
                        <span className={styles.media}>
                          <SiteImage
                            src={item.image}
                            alt={item.title}
                            fallbackText={item.title}
                            className={styles.thumb}
                          />
                          <span className={styles.playRing} aria-hidden="true">
                            <Play size={18} fill="currentColor" />
                          </span>
                          {item.duration ? <span className={styles.duration}>{item.duration}</span> : null}
                          <span className={styles.ctrBadge}>
                            <TrendingUp size={12} aria-hidden="true" />
                            {formatCtr(item.ctr)} CTR
                          </span>
                        </span>

                        <span className={styles.info}>
                          <span className={styles.channelRow}>
                            <span className={styles.avatar} style={{ background: avatarTint(item.channel || siteName) }}>
                              {(item.channel || siteName).slice(0, 1).toUpperCase()}
                            </span>
                            <span className={styles.channelMeta}>
                              <span className={styles.channelName}>
                                {item.channel || siteName}
                                <BadgeCheck size={14} aria-hidden="true" />
                              </span>
                              <span className={styles.published}>{item.published || "On YouTube"}</span>
                            </span>
                            <ArrowUpRight size={17} className={styles.goIcon} aria-hidden="true" />
                          </span>
                          <span className={styles.videoTitle}>{item.title}</span>
                          <span className={styles.stats}>
                            <span>
                              <Eye size={14} aria-hidden="true" />
                              {formatViewCount(item.views)} views
                            </span>
                            <span>
                              <BarChart3 size={14} aria-hidden="true" />
                              {formatCtr(item.ctr)} CTR
                            </span>
                            <span>
                              <ThumbsUp size={14} aria-hidden="true" />
                              {formatViewCount(item.likes)}
                            </span>
                          </span>
                          <span className={styles.viewBar} aria-hidden="true">
                            <i style={{ width: `${Math.max(8, Math.min(100, item.ctr * 8))}%` }} />
                          </span>
                        </span>
                      </button>
                    </motion.article>
                  ))}
                </AnimatePresence>
              </motion.div>
            ) : (
              <div className={styles.empty}>
                <Flame size={22} aria-hidden="true" />
                <p>Nothing in this topic yet. Try another filter.</p>
                <button type="button" className={`${shared.btn} ${shared.btnGhost}`} onClick={() => setTopic("All")}>
                  Show all videos
                </button>
              </div>
            )}
          </>
        ) : (
          <div className={styles.empty}>
            <Flame size={22} aria-hidden="true" />
            <p>
              New videos are being added soon. In the meantime, <a href="#work">browse the portfolio</a>.
            </p>
          </div>
        )}
      </div>

      <ProofDialog
        item={activeItem}
        onClose={() => setActiveId(null)}
        onPrev={() => step(-1)}
        onNext={() => step(1)}
      />
    </section>
  );
}
