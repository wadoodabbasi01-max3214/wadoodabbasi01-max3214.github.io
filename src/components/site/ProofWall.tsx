"use client";

import { useCallback, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, BadgeCheck, Clock, Eye, Heart, Play, TrendingUp } from "lucide-react";
import type { YoutubeItem } from "@/lib/types";
import { formatCtr, formatViewCount, youtubeVideoId } from "@/lib/youtube";
import SiteImage from "./SiteImage";
import ProofModal from "./ProofModal";
import forge from "./forge.module.css";
import styles from "./proof.module.css";

type SortKey = "views" | "ctr" | "likes";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "views", label: "Views" },
  { key: "ctr", label: "CTR" },
  { key: "likes", label: "Likes" },
];

export default function ProofWall({ youtube, siteName }: { youtube: YoutubeItem[]; siteName: string }) {
  const items = useMemo(() => youtube.filter((item) => item.visible !== false), [youtube]);
  const categories = useMemo(() => {
    const list = Array.from(new Set(items.map((item) => item.category).filter(Boolean)));
    return ["All", ...list];
  }, [items]);

  const [sort, setSort] = useState<SortKey>("views");
  const [topic, setTopic] = useState("All");
  const [openId, setOpenId] = useState<string | null>(null);

  const list = useMemo(() => {
    const filtered = topic === "All" ? items : items.filter((item) => item.category === topic);
    return [...filtered].sort((a, b) => {
      if (sort === "ctr") return b.ctr - a.ctr;
      if (sort === "likes") return b.likes - a.likes;
      return b.views - a.views;
    });
  }, [items, sort, topic]);

  const openIndex = openId ? list.findIndex((item) => item.id === openId) : -1;
  const close = useCallback(() => setOpenId(null), []);
  const step = useCallback(
    (delta: number) => {
      setOpenId((current) => {
        if (!current || !list.length) return current;
        const i = list.findIndex((item) => item.id === current);
        return list[(i + delta + list.length) % list.length].id;
      });
    },
    [list],
  );

  return (
    <section className={styles.section} id="proof" data-zone>
      <span className={styles.scrim} aria-hidden="true" />
      <div className={forge.container}>
        <div className={styles.panel}>
          <div className={styles.headRow}>
            <div className={styles.headText}>
              <span className={forge.eyebrow}>
                <span className={forge.eyebrowNo}>04</span> The proof
              </span>
              <h2 className={forge.title}>
                Real videos. <span className={forge.accent}>Real numbers.</span>
              </h2>
              <p className={forge.lead}>Sorted by what matters. Tap any card to open the video.</p>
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
              <div className={styles.tools}>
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
                <span className={forge.lead} style={{ fontSize: "0.82rem" }}>
                  {list.length} videos
                </span>
              </div>

              {list.length ? (
                <div className={styles.grid}>
                  {list.map((item, i) => {
                    const videoId = youtubeVideoId(item.videoUrl);
                    const liveImage = item.liveImage || (videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : "");
                    const fallback = [videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : "", item.image].filter(
                      (src): src is string => Boolean(src) && src !== liveImage,
                    );
                    return (
                      <motion.article
                        key={item.id}
                        className={styles.card}
                        initial={{ opacity: 0, y: 26 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, margin: "-40px" }}
                        transition={{ duration: 0.45, delay: Math.min(i, 7) * 0.035, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <button
                          type="button"
                          className={styles.cardBtn}
                          onClick={() => setOpenId(item.id)}
                          aria-label={`Open ${item.title} by ${item.channel || siteName}`}
                        >
                          <span className={styles.media}>
                            <SiteImage
                              src={liveImage || item.image}
                              fallbackSrc={fallback}
                              alt={item.title}
                              fallbackText={item.title}
                              className={styles.thumb}
                            />
                            <span className={styles.playRing} aria-hidden="true">
                              <Play size={20} fill="currentColor" />
                            </span>
                            {item.duration ? <span className={styles.duration}>{item.duration}</span> : null}
                            <span className={styles.ctrBadge}>
                              <TrendingUp size={11} aria-hidden="true" />
                              {formatCtr(item.ctr)} CTR
                            </span>
                          </span>

                          <span className={styles.info}>
                            <span className={styles.channelRow}>
                              <span className={styles.avatar} aria-hidden="true">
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
                              <span className={styles.stat}>
                                <Eye size={13} aria-hidden="true" />
                                {formatViewCount(item.views)} views
                              </span>
                              <span className={`${styles.stat} ${styles.statHot}`}>
                                <Heart size={13} aria-hidden="true" />
                                {formatViewCount(item.likes)}
                              </span>
                              <span className={styles.stat}>
                                <Clock size={13} aria-hidden="true" />
                                {item.category}
                              </span>
                            </span>
                          </span>
                        </button>
                      </motion.article>
                    );
                  })}
                </div>
              ) : (
                <div className={styles.empty}>
                  <p>No videos in this topic yet.</p>
                  <button type="button" className={`${forge.btn} ${forge.btnPrimary}`} onClick={() => setTopic("All")}>
                    Show all videos
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className={styles.empty}>
              <p>No videos added yet. Add a YouTube link in the studio and it will show up here.</p>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {openIndex >= 0 ? <ProofModal items={list} index={openIndex} onClose={close} onStep={step} /> : null}
      </AnimatePresence>
    </section>
  );
}
