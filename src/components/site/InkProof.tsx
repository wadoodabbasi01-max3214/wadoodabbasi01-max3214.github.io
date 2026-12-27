"use client";

import { useCallback, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { BadgeCheck, ChevronDown, Heart, Play, PlaySquare, Search, TrendingUp } from "lucide-react";
import dynamic from "next/dynamic";
import type { YoutubeItem } from "@/lib/types";
import { formatCtr, formatViewCount, normalizeYoutubeUrl, youtubeVideoId } from "@/lib/youtube";
import InkButton from "./InkButton";
import InkTitle from "./InkTitle";
import SiteImage from "./SiteImage";
import ink from "./ink.module.css";
import styles from "./inkYoutube.module.css";

const InkProofDialog = dynamic(() => import("./InkProofDialog"), { ssr: false });
const FIRST = 12;

function VideoCard({
  item,
  siteName,
  index,
  reduce,
  onOpen,
}: {
  item: YoutubeItem;
  siteName: string;
  index: number;
  reduce: boolean;
  onOpen: (id: string) => void;
}) {
  const videoId = youtubeVideoId(item.videoUrl);
  const youtubeHref = normalizeYoutubeUrl(item.videoUrl);
  const hq = videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : "";
  const live = item.liveImage || hq;
  const src = live || item.image;
  const fallback = [hq, item.image].filter((s): s is string => Boolean(s) && s !== src);
  const channel = item.channel || siteName;
  const initial = channel.slice(0, 1).toUpperCase();

  const inner = (
    <>
      <span className={styles.thumb}>
        <SiteImage
          src={src}
          fallbackSrc={fallback}
          alt={item.title}
          fallbackText={item.title}
          className={styles.thumbImg}
        />
      </span>
      {item.duration ? <span className={styles.duration}>{item.duration}</span> : null}
      {item.ctr > 0 ? (
        <span className={styles.ctr}>
          <TrendingUp size={11} aria-hidden="true" />
          CTR {formatCtr(item.ctr)}
        </span>
      ) : null}
      <span className={styles.playOverlay} aria-hidden="true">
        <span>
          <Play size={16} fill="currentColor" />
        </span>
      </span>
    </>
  );

  return (
    <motion.article
      className={styles.video}
      initial={reduce ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.5, delay: reduce ? 0 : (index % 4) * 0.05, ease: [0.16, 1, 0.3, 1] }}
      data-cam-focus="video"
    >
      {youtubeHref ? (
        <a
          className={styles.thumbBtn}
          href={youtubeHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Watch ${item.title} on YouTube`}
        >
          {inner}
        </a>
      ) : (
        <button
          type="button"
          className={styles.thumbBtn}
          onClick={() => onOpen(item.id)}
          aria-label={`Open ${item.title}`}
        >
          {inner}
        </button>
      )}

      <div className={styles.meta}>
        <span className={styles.miniAvatar} aria-hidden="true">
          {initial}
        </span>
        <div className={styles.metaText}>
          <h3 className={styles.title}>{item.title}</h3>
          <p className={styles.sub}>
            <span className={styles.channelName}>
              {channel}
              {videoId ? <BadgeCheck size={12} aria-hidden="true" /> : null}
            </span>
          </p>
          <p className={styles.sub}>
            <span>{formatViewCount(item.views)} views</span>
            {item.published ? (
              <>
                <span aria-hidden="true">·</span>
                <span>{item.published}</span>
              </>
            ) : null}
            {item.likes > 0 ? (
              <>
                <span aria-hidden="true">·</span>
                <span className={styles.likes}>
                  <Heart size={11} aria-hidden="true" />
                  {formatViewCount(item.likes)}
                </span>
              </>
            ) : null}
          </p>
        </div>
      </div>
    </motion.article>
  );
}

export default function InkProof({ youtube, siteName }: { youtube: YoutubeItem[]; siteName: string }) {
  const reduce = useReducedMotion() === true;
  const items = useMemo(() => youtube.filter((item) => item.visible !== false), [youtube]);
  const [showAll, setShowAll] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const openIndex = openId ? items.findIndex((item) => item.id === openId) : -1;
  const close = useCallback(() => setOpenId(null), []);
  const step = useCallback(
    (delta: number) => {
      setOpenId((current) => {
        if (!current || !items.length) return current;
        const i = items.findIndex((item) => item.id === current);
        return items[(i + delta + items.length) % items.length].id;
      });
    },
    [items],
  );

  const shown = showAll ? items : items.slice(0, FIRST);
  const linkedCount = items.filter((item) => youtubeVideoId(item.videoUrl)).length;
  const handle = siteName.toLowerCase().replace(/[^a-z0-9]/g, "") || "channel";
  const initial = (siteName || "T").slice(0, 1).toUpperCase();

  return (
    <section className={`${ink.section} ${styles.section}`} id="proof" data-zone data-cam-section="proof" aria-label="YouTube proof">
      <div className={ink.container}>
        <div className={styles.headRow} data-cam-parallax="mid">
          <InkTitle text="Real videos." accent="Real numbers." />
        </div>

        {items.length ? (
          <motion.div
            className={styles.window}
            initial={reduce ? false : { opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.08 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className={styles.topBar}>
              <div className={styles.ytBrand}>
                <span className={styles.ytMark} aria-hidden="true">
                  <Play size={12} fill="currentColor" />
                </span>
                <span className={styles.ytWord}>YouTube</span>
              </div>
              <div className={styles.search} aria-hidden="true">
                <span className={styles.searchText}>Search</span>
                <span className={styles.searchBtn}>
                  <Search size={15} />
                </span>
              </div>
              <span className={styles.liveChip}>
                <span className={styles.liveDot} aria-hidden="true" />
                {linkedCount > 0 ? `${linkedCount} linked` : "Previews"}
              </span>
            </div>

            <div className={styles.channelBar}>
              <span className={styles.avatar} aria-hidden="true">
                {initial}
              </span>
              <div className={styles.channelText}>
                <strong>
                  {siteName}
                  {linkedCount > 0 ? <BadgeCheck size={14} aria-hidden="true" /> : null}
                </strong>
                <span>
                  @{handle} · {items.length} videos
                </span>
              </div>
              <span className={styles.tabOn}>Videos</span>
            </div>

            <div className={styles.grid} data-cam-group>
              {shown.map((item, i) => (
                <VideoCard key={item.id} item={item} siteName={siteName} index={i} reduce={reduce} onOpen={setOpenId} />
              ))}
            </div>

            {items.length > FIRST ? (
              <div className={styles.moreRow}>
                <button
                  type="button"
                  className={styles.moreBtn}
                  onClick={() => setShowAll((v) => !v)}
                  data-cam-focus="cta"
                  data-cam-magnetic="0.7"
                >
                  {showAll ? "Show fewer" : `Show all ${items.length} videos`}
                  <ChevronDown size={16} aria-hidden="true" className={showAll ? styles.flip : undefined} />
                </button>
              </div>
            ) : null}
          </motion.div>
        ) : (
          <div className={styles.empty}>
            <span className={styles.emptyIcon} aria-hidden="true">
              <PlaySquare size={24} />
            </span>
            <h3 className={styles.emptyTitle}>No videos linked yet.</h3>
            <p className={styles.emptyText}>
              Paste a YouTube link in the studio and the thumbnail, views and details fill this feed by themselves.
            </p>
            <InkButton href="/admin" variant="ghost" size="sm">
              Open the studio
            </InkButton>
          </div>
        )}
      </div>

      <AnimatePresence>
        {openIndex >= 0 && items[openIndex] ? (
          <InkProofDialog items={items} index={openIndex} onClose={close} onStep={step} />
        ) : null}
      </AnimatePresence>
    </section>
  );
}
