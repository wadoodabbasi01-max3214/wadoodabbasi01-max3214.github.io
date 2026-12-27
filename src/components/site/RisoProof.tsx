"use client";

import { useCallback, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, BadgeCheck, Clock, Eye, Heart, Play, TrendingUp } from "lucide-react";
import type { YoutubeItem } from "@/lib/types";
import { formatCtr, formatViewCount, youtubeVideoId } from "@/lib/youtube";
import SiteImage from "./SiteImage";
import dynamic from "next/dynamic";

const RisoProofDialog = dynamic(() => import("./RisoProofDialog"), { ssr: false });
import forge from "./riso.module.css";
import styles from "./risoProof.module.css";
import RisoTitle from "./RisoTitle";

export default function RisoProof({ youtube, siteName }: { youtube: YoutubeItem[]; siteName: string }) {
  const items = useMemo(() => youtube.filter((item) => item.visible !== false), [youtube]);
  const [openId, setOpenId] = useState<string | null>(null);

  const list = useMemo(() => [...items].sort((a, b) => b.views - a.views), [items]);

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
    <section className={`${forge.section} ${forge.onNight}`} id="proof" data-zone>
      <div className={forge.container}>
        <div className={styles.panel}>
          <div className={styles.chromeBar} aria-hidden="true">
            <span className={styles.dots}>
              <i />
              <i />
              <i />
            </span>
            <span className={styles.chromeLabel}>Thumbforge on YouTube</span>
          </div>

          <div className={styles.headRow}>
            <div className={`${styles.headText} tfRise`}>
              <span className={forge.eyebrow}>
                <span className={forge.eyebrowNo}>02</span> The proof
              </span>
              <RisoTitle text="Receipts," accent="not promises." className={styles.title} />
            </div>
          </div>

          {items.length ? (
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
                          <Play size={18} fill="currentColor" />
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
              <p>Videos are on their way.</p>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {openIndex >= 0 ? (
          <RisoProofDialog items={list} index={openIndex} onClose={close} onStep={step} />
        ) : null}
      </AnimatePresence>
    </section>
  );
}
