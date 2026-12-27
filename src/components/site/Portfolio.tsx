"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import type { WorkItem } from "@/lib/types";
import forge from "./forge.module.css";
import styles from "./work.module.css";
import PortfolioDialog from "./PortfolioDialog";

const PAGE_SIZE = 15;

function Tile({
  item,
  index,
  onOpen,
}: {
  item: WorkItem;
  index: number;
  onOpen: () => void;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLButtonElement>(null);

  const onMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (reduce || event.pointerType === "touch") return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    el.style.setProperty("--ry", `${(px * 10).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${(-py * 8).toFixed(2)}deg`);
  };

  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--rx", "0deg");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 26 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: Math.min(index, 8) * 0.035, ease: [0.22, 1, 0.36, 1] }}
    >
      <button
        ref={ref}
        type="button"
        className={styles.tile}
        onClick={onOpen}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        aria-label={`Open ${item.title}`}
      >
        <span className={styles.thumb}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.image} alt={item.alt || item.title} loading="lazy" decoding="async" draggable={false} />
          <span className={styles.num}>{String(index + 1).padStart(2, "0")}</span>
          <span className={styles.openPill}>
            Open
            <ArrowUpRight size={13} aria-hidden="true" />
          </span>
        </span>
        <span className={styles.meta}>
          <span className={styles.tileTitle}>{item.title}</span>
          <span className={styles.tileCat}>{item.category}</span>
        </span>
      </button>
    </motion.div>
  );
}

export default function Portfolio({ work }: { work: WorkItem[] }) {
  const items = useMemo(() => work.filter((w) => w.visible !== false), [work]);
  const categories = useMemo(() => ["All", ...Array.from(new Set(items.map((w) => w.category)))], [items]);
  const [category, setCategory] = useState("All");
  const [page, setPage] = useState(1);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const filtered = useMemo(
    () => (category === "All" ? items : items.filter((w) => w.category === category)),
    [items, category],
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [category]);

  useEffect(() => {
    if (page !== safePage) setPage(safePage);
  }, [page, safePage]);

  const go = useCallback(
    (next: number) => setPage(Math.min(pageCount, Math.max(1, next))),
    [pageCount],
  );

  const close = useCallback(() => setOpenIndex(null), []);
  const step = useCallback(
    (delta: number) => {
      setOpenIndex((current) => {
        if (current === null || !filtered.length) return current;
        return (current + delta + filtered.length) % filtered.length;
      });
    },
    [filtered.length],
  );

  const from = filtered.length ? (safePage - 1) * PAGE_SIZE + 1 : 0;
  const to = Math.min(filtered.length, safePage * PAGE_SIZE);

  return (
    <section className={styles.section} id="work" data-zone>
      <span className={styles.scrim} aria-hidden="true" />
      <div className={forge.container}>
        <div className={styles.headRow}>
          <div className={styles.headCopy}>
            <span className={forge.eyebrow}>
              <span className={forge.eyebrowNo}>02</span> Selected work
            </span>
            <h2 className={forge.title}>
              {items.length} thumbnails. <span className={forge.accent}>Zero wasted pixels.</span>
            </h2>
          </div>
        </div>

        <div className={styles.toolbar}>
          <div className={styles.chips} role="tablist" aria-label="Filter thumbnails by topic">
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
                {cat !== "All" ? (
                  <span className={styles.chipCount}>{items.filter((w) => w.category === cat).length}</span>
                ) : (
                  <span className={styles.chipCount}>{items.length}</span>
                )}
              </button>
            ))}
          </div>

          <div className={styles.pager} aria-label="Pages">
            <button
              type="button"
              className={forge.btnIcon}
              onClick={() => go(safePage - 1)}
              disabled={safePage <= 1}
              aria-label="Previous page"
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <span className={styles.selectWrap}>
              <select
                className={styles.select}
                value={safePage}
                onChange={(e) => setPage(Number(e.target.value))}
                aria-label="Choose page"
              >
                {Array.from({ length: pageCount }, (_, i) => (
                  <option key={i} value={i + 1}>
                    Page {i + 1} of {pageCount}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className={styles.selectChevron} aria-hidden="true" />
            </span>
            <button
              type="button"
              className={forge.btnIcon}
              onClick={() => go(safePage + 1)}
              disabled={safePage >= pageCount}
              aria-label="Next page"
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className={styles.metaRow} aria-live="polite">
          <span>
            Showing {from}–{to} of {filtered.length}
          </span>
          <span>{category === "All" ? "Every topic" : category}</span>
        </div>

        {pageItems.length ? (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${category}-${safePage}`}
              className={styles.grid}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.16 } }}
              transition={{ duration: 0.25 }}
            >
              {pageItems.map((item, i) => (
                <Tile
                  key={item.id}
                  item={item}
                  index={(safePage - 1) * PAGE_SIZE + i}
                  onOpen={() => setOpenIndex(filtered.findIndex((w) => w.id === item.id))}
                />
              ))}
            </motion.div>
          </AnimatePresence>
        ) : (
          <div className={styles.empty}>
            <p>No thumbnails in this topic yet.</p>
            <button type="button" className={`${forge.btn} ${forge.btnPrimary}`} onClick={() => setCategory("All")}>
              Show all {items.length}
            </button>
          </div>
        )}
      </div>

      <AnimatePresence>
        {openIndex !== null ? (
          <PortfolioDialog items={filtered} index={openIndex} onClose={close} onStep={step} />
        ) : null}
      </AnimatePresence>
    </section>
  );
}
