"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import type { WorkItem } from "@/lib/types";
import forge from "./riso.module.css";
import styles from "./risoWork.module.css";
import dynamic from "next/dynamic";

const RisoWorkDialog = dynamic(() => import("./RisoWorkDialog"), { ssr: false });
import RisoTitle from "./RisoTitle";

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
    el.style.setProperty("--ry", `${(px * 9).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${(-py * 7).toFixed(2)}deg`);
  };

  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--rx", "0deg");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "0px 0px -6% 0px" }}
      transition={{ duration: 0.55, delay: Math.min(index, 8) * 0.04, ease: [0.22, 1, 0.36, 1] }}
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
        <span className={styles.frame}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.image} alt={item.alt || item.title} loading="lazy" decoding="async" draggable={false} />
          <span className={styles.num} aria-hidden="true">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className={styles.viewPill} aria-hidden="true">
            View
            <ArrowUpRight size={12} />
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

export default function RisoWork({ work }: { work: WorkItem[] }) {
  const items = useMemo(() => work.filter((w) => w.visible !== false), [work]);
  const [page, setPage] = useState(1);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const pageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageItems = items.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  useEffect(() => {
    if (page !== safePage) setPage(safePage);
  }, [page, safePage]);

  const go = useCallback((next: number) => setPage(Math.min(pageCount, Math.max(1, next))), [pageCount]);

  const close = useCallback(() => setOpenIndex(null), []);
  const step = useCallback(
    (delta: number) => {
      setOpenIndex((current) => {
        if (current === null || !items.length) return current;
        return (current + delta + items.length) % items.length;
      });
    },
    [items.length],
  );

  const from = items.length ? (safePage - 1) * PAGE_SIZE + 1 : 0;
  const to = Math.min(items.length, safePage * PAGE_SIZE);

  return (
    <section className={forge.section} id="work" data-zone>
      <span className={`${forge.reg} ${styles.regA} tfDrift`} aria-hidden="true" />
      <div className={forge.container}>
        <div className={`${styles.headRow} tfRise`}>
          <div className={forge.head}>
            <span className={forge.eyebrow}>
              <span className={forge.eyebrowNo}>04</span> Portfolio
            </span>
            <RisoTitle text="Work that" accent="earned the click." />
          </div>
        </div>

        <div className={`${styles.toolbar} tfRise`}>
          <div className={styles.pager} aria-label="Pages">
            <button
              type="button"
              className={styles.pagerBtn}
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
              className={styles.pagerBtn}
              onClick={() => go(safePage + 1)}
              disabled={safePage >= pageCount}
              aria-label="Next page"
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className={`${styles.metaRow} tfFade`} aria-live="polite">
          <span>
            {String(from).padStart(2, "0")}–{String(to).padStart(2, "0")} of {items.length}
          </span>
        </div>

        {pageItems.length ? (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={safePage}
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
                  onOpen={() => setOpenIndex(items.findIndex((w) => w.id === item.id))}
                />
              ))}
            </motion.div>
          </AnimatePresence>
        ) : (
          <div className={styles.empty}>
            <p>Nothing here yet.</p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {openIndex !== null ? (
          <RisoWorkDialog items={items} index={openIndex} onClose={close} onStep={step} />
        ) : null}
      </AnimatePresence>
    </section>
  );
}
