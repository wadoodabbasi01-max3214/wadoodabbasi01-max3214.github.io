"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { motion } from "framer-motion";
import { useReducedMotion } from "@/lib/useReducedMotion";
import type { Variants } from "framer-motion";
import { ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import type { WorkItem } from "@/lib/types";
import ink from "./ink.module.css";
import InkTitle from "./InkTitle";
import styles from "./inkWork.module.css";

const PAGE_SIZE = 15;

const gridVar: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.035, delayChildren: 0.04 } },
};

const tileVar: Variants = {
  hidden: { opacity: 0, y: 26, scale: 0.965 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.52, ease: [0.16, 1, 0.3, 1] },
  },
};

export default function InkWork({ work, onOpen }: { work: WorkItem[]; onOpen: (item: WorkItem) => void }) {
  const reduce = useReducedMotion() === true;
  const items = useMemo(() => work.filter((w) => w.visible !== false), [work]);
  const [page, setPage] = useState(1);

  const pageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageItems = items.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  useEffect(() => {
    if (page !== safePage) setPage(safePage);
  }, [page, safePage]);

  const go = useCallback((next: number) => setPage(Math.min(pageCount, Math.max(1, next))), [pageCount]);
  const from = items.length ? (safePage - 1) * PAGE_SIZE + 1 : 0;
  const to = Math.min(items.length, safePage * PAGE_SIZE);

  const onTilt = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (reduce || event.pointerType === "touch") return;
    const el = event.currentTarget;
    const rect = el.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    el.style.setProperty("--rx", `${(-ny * 7).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${(nx * 9).toFixed(2)}deg`);
  };

  const onTiltLeave = (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.currentTarget.style.setProperty("--rx", "0deg");
    event.currentTarget.style.setProperty("--ry", "0deg");
  };

  return (
    <section className={`${ink.section} ${styles.section}`} id="work" data-zone data-cam-section="work" aria-label="Portfolio">
      <div className={ink.container}>
        <div className={styles.headRow} data-cam-parallax="mid">
          <div className={styles.titleRow}>
            <InkTitle text="Work that" accent="earned the click." />
            {items.length ? (
              <span className={styles.total} aria-hidden="true">
                <b>{items.length}</b>
                <i>covers</i>
              </span>
            ) : null}
          </div>
        </div>

        <div className={styles.toolbar}>
          <div className={styles.rangeWrap}>
            <span className={styles.range} aria-live="polite">
              <b>{String(from).padStart(2, "0")}</b>–{String(to).padStart(2, "0")} <i>/ {items.length}</i>
            </span>
            <span className={styles.progress} aria-hidden="true">
              <motion.span
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: safePage / pageCount }}
                viewport={{ once: false }}
                transition={{ duration: reduce ? 0 : 0.55, ease: [0.16, 1, 0.3, 1] }}
              />
            </span>
          </div>

          <div className={styles.pager} aria-label="Pages">
            <button
              type="button"
              className={styles.pagerBtn}
              onClick={() => go(safePage - 1)}
              disabled={safePage <= 1}
              aria-label="Previous page"
              data-cam-magnetic="0.35"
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
              data-cam-magnetic="0.35"
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        {pageItems.length ? (
          <motion.div
            key={safePage}
            className={styles.grid}
            variants={gridVar}
            data-cam-group
            initial={reduce ? false : "hidden"}
            whileInView="show"
            viewport={{ once: true, amount: 0.06 }}
          >
            {pageItems.map((item, i) => {
              const globalIndex = (safePage - 1) * PAGE_SIZE + i;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  className={styles.tile}
                  variants={tileVar}
                  onClick={() => onOpen(item)}
                  onPointerMove={onTilt}
                  onPointerLeave={onTiltLeave}
                  aria-label={`Open ${item.title}`}
                  data-cam-focus="tile"
                >
                  <span className={styles.frame}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.image}
                      alt={item.alt || item.title}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                    />
                    <span className={styles.shade} aria-hidden="true" />
                    <span className={styles.num} aria-hidden="true">
                      {String(globalIndex + 1).padStart(2, "0")}
                    </span>
                    <span className={styles.viewPill} aria-hidden="true">
                      Open
                      <ArrowUpRight size={13} />
                    </span>
                  </span>
                  <span className={styles.meta}>
                    <span className={styles.tileTitle}>{item.title}</span>
                    <span className={styles.tileCat}>{item.category}</span>
                  </span>
                  <span className={styles.underline} aria-hidden="true" />
                </motion.button>
              );
            })}
          </motion.div>
        ) : (
          <div className={styles.empty}>
            <span className={styles.emptyMark} aria-hidden="true">
              00
            </span>
            <p>Nothing here yet. New covers are on the way.</p>
          </div>
        )}
      </div>
    </section>
  );
}
