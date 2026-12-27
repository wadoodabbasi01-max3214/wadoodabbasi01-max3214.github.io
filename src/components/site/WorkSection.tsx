"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { WorkItem } from "@/lib/types";
import SiteImage from "./SiteImage";
import WorkDialog from "./WorkDialog";
import shared from "./shared.module.css";
import styles from "./work.module.css";

const PAGE_SIZE = 15;
const EASE = [0.22, 1, 0.36, 1] as const;

function WorkCard({
  item,
  index,
  onOpen,
}: {
  item: WorkItem;
  index: number;
  onOpen: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const reduce = useReducedMotion();

  const onMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (reduce) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    el.style.setProperty("--ry", `${(px - 0.5) * 7}deg`);
    el.style.setProperty("--rx", `${(0.5 - py) * 7}deg`);
    el.style.setProperty("--mx", `${px * 100}%`);
    el.style.setProperty("--my", `${py * 100}%`);
  };

  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--rx", "0deg");
  };

  return (
    <motion.article
      className={`${styles.card} ${index === 0 ? styles.cardBig : ""}`}
      layout
      initial={{ opacity: 0, y: 26, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.45, ease: EASE, delay: Math.min(index * 0.035, 0.32) }}
    >
      <button
        ref={ref}
        type="button"
        className={styles.cardBtn}
        onClick={onOpen}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        aria-label={`Open ${item.title}, ${item.category}`}
      >
        <span className={styles.media}>
          <SiteImage
            src={item.image}
            alt={item.alt || item.title}
            fallbackText={item.title}
            className={styles.image}
          />
          <span className={styles.shine} aria-hidden="true" />
          <span className={styles.cat}>{item.category}</span>
          {item.result ? <span className={styles.result}>{item.result}</span> : null}
          <span className={styles.openIcon} aria-hidden="true">
            <ArrowUpRight size={18} />
          </span>
        </span>
        <span className={styles.meta}>
          <span className={styles.cardTitle}>{item.title}</span>
          <ArrowRight className={styles.metaArrow} size={16} aria-hidden="true" />
        </span>
      </button>
    </motion.article>
  );
}

export default function WorkSection({ work }: { work: WorkItem[] }) {
  const visible = useMemo(() => work.filter((item) => item.visible !== false), [work]);
  const categories = useMemo(() => {
    const list = Array.from(new Set(visible.map((item) => item.category).filter(Boolean)));
    return ["All", ...list];
  }, [visible]);

  const [category, setCategory] = useState("All");
  const [page, setPage] = useState(0);
  const [activeId, setActiveId] = useState<string | null>(null);

  const filtered = useMemo(
    () => (category === "All" ? visible : visible.filter((item) => item.category === category)),
    [visible, category],
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const paged = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);
  const offset = safePage * PAGE_SIZE;

  useEffect(() => {
    setPage(0);
  }, [category]);

  const activeIndex = activeId ? filtered.findIndex((w) => w.id === activeId) : -1;
  const activeItem = activeIndex >= 0 ? filtered[activeIndex] : null;

  const step = useCallback(
    (dir: number) => {
      if (!filtered.length) return;
      setActiveId((current) => {
        const i = current ? filtered.findIndex((w) => w.id === current) : 0;
        const next = (i + dir + filtered.length) % filtered.length;
        return filtered[next].id;
      });
    },
    [filtered],
  );

  const selectPage = (next: number) => {
    const clamped = Math.max(0, Math.min(pageCount - 1, next));
    setPage(clamped);
  };

  const from = filtered.length ? offset + 1 : 0;
  const to = Math.min(offset + PAGE_SIZE, filtered.length);

  return (
    <section className={`${shared.section} ${styles.section}`} id="work">
      <div className={shared.container}>
        <div className={`${shared.head} ${styles.headRow}`}>
          <div className={styles.headText}>
            <span className={shared.eyebrow}>
              <span className={shared.eyebrowNo}>02</span> Portfolio
            </span>
            <h2 className={shared.title}>
              The work. <span className={shared.titleAccent}>Pick a favourite.</span>
            </h2>
            <p className={shared.lead}>
              {visible.length} thumbnails. {PAGE_SIZE} at a time.
            </p>
          </div>

          <div className={styles.pager}>
            <button
              type="button"
              className={`${shared.btnIcon} ${styles.pagerBtn}`}
              onClick={() => selectPage(safePage - 1)}
              disabled={safePage === 0}
              aria-label="Previous page"
            >
              <ChevronLeft size={19} aria-hidden="true" />
            </button>
            <label className={styles.selectWrap}>
              <span className={styles.srOnly}>Page</span>
              <select
                className={styles.select}
                value={safePage}
                onChange={(event) => selectPage(Number(event.target.value))}
                aria-label="Portfolio page"
              >
                {Array.from({ length: pageCount }, (_, i) => (
                  <option key={i} value={i}>
                    Page {i + 1} of {pageCount}
                  </option>
                ))}
              </select>
              <ChevronRight size={15} className={styles.selectIcon} aria-hidden="true" />
            </label>
            <button
              type="button"
              className={`${shared.btnIcon} ${styles.pagerBtn}`}
              onClick={() => selectPage(safePage + 1)}
              disabled={safePage >= pageCount - 1}
              aria-label="Next page"
            >
              <ChevronRight size={19} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className={styles.filters} role="tablist" aria-label="Filter thumbnails by topic">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={category === cat}
              className={`${styles.chip} ${category === cat ? styles.chipActive : ""}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className={styles.metaRow}>
          <span className={styles.range}>
            Showing {from}–{to} of {filtered.length}
          </span>
          <span className={styles.tapHint}>Tap a thumbnail to open it</span>
        </div>

        {paged.length ? (
          <motion.div className={styles.grid} layout>
            <AnimatePresence mode="popLayout">
              {paged.map((item, i) => (
                <WorkCard key={item.id} item={item} index={i} onOpen={() => setActiveId(item.id)} />
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          <div className={styles.empty}>
            <p>
              {visible.length
                ? "Nothing in this topic yet. More thumbnails are on the way."
                : "Fresh thumbnails are on the way. Check back soon."}
            </p>
            {category !== "All" ? (
              <button type="button" className={`${shared.btn} ${shared.btnGhost}`} onClick={() => setCategory("All")}>
                Show all thumbnails
              </button>
            ) : null}
          </div>
        )}

        {pageCount > 1 && paged.length ? (
          <div className={styles.bottomNav}>
            <button
              type="button"
              className={`${shared.btn} ${shared.btnGhost}`}
              onClick={() => selectPage(safePage - 1)}
              disabled={safePage === 0}
            >
              <ChevronLeft size={17} aria-hidden="true" />
              Previous
            </button>
            <span className={styles.bottomPage}>
              {safePage + 1} / {pageCount}
            </span>
            <button
              type="button"
              className={`${shared.btn} ${shared.btnGhost}`}
              onClick={() => selectPage(safePage + 1)}
              disabled={safePage >= pageCount - 1}
            >
              Next
              <ChevronRight size={17} aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>

      <WorkDialog
        item={activeItem}
        index={activeIndex}
        total={filtered.length}
        onClose={() => setActiveId(null)}
        onPrev={() => step(-1)}
        onNext={() => step(1)}
      />
    </section>
  );
}
