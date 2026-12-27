"use client";

import type { CSSProperties } from "react";
import type { WorkItem } from "@/lib/types";
import { cx } from "@/lib/utils";
import ThumbVisual from "./ThumbVisual";
import styles from "./site.module.css";

function buildSequence(items: WorkItem[], offset: number, minimum: number): WorkItem[] {
  if (items.length === 0) return [];
  const target = Math.max(minimum, items.length);
  return Array.from({ length: target }, (_, index) => items[(index + offset) % items.length]);
}

type RowStyle = CSSProperties & { "--row-factor"?: string };

export function MiniRibbonRow({
  items,
  reverse = false,
  factor = 1,
  offset = 0,
}: {
  items: WorkItem[];
  reverse?: boolean;
  factor?: number;
  offset?: number;
}) {
  const sequence = buildSequence(items, offset, 8);
  if (sequence.length === 0) return null;
  const trackStyle: RowStyle = { "--row-factor": String(factor) };

  return (
    <div className={styles.miniTrack} style={trackStyle} data-reverse={reverse ? "true" : "false"}>
      {[0, 1].map((copy) => (
        <div className={styles.miniGroup} key={copy} aria-hidden="true">
          {sequence.map((item, index) => (
            <div className={styles.miniCard} key={`${copy}-${item.id}-${index}`}>
              <ThumbVisual item={item} size="mini" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function HeroRibbonBackdrop({ items }: { items: WorkItem[] }) {
  if (items.length === 0) return null;
  return (
    <div className={styles.heroRibbons} aria-hidden="true">
      <div className={cx(styles.heroRibbonRow, styles.heroRibbonOne)}>
        <MiniRibbonRow items={items} factor={1.05} offset={0} />
      </div>
      <div className={cx(styles.heroRibbonRow, styles.heroRibbonTwo)}>
        <MiniRibbonRow items={items} factor={0.82} offset={2} reverse />
      </div>
      <div className={cx(styles.heroRibbonRow, styles.heroRibbonThree)}>
        <MiniRibbonRow items={items} factor={1.24} offset={4} />
      </div>
    </div>
  );
}

export function RibbonRow({
  items,
  reverse = false,
  factor = 1,
  offset = 0,
}: {
  items: WorkItem[];
  reverse?: boolean;
  factor?: number;
  offset?: number;
}) {
  const sequence = buildSequence(items, offset, 6);
  if (sequence.length === 0) return null;
  const trackStyle: RowStyle = { "--row-factor": String(factor) };

  return (
    <div className={styles.ribbonRow}>
      <div
        className={styles.ribbonTrack}
        style={trackStyle}
        data-reverse={reverse ? "true" : "false"}
        aria-hidden="true"
      >
        {[0, 1].map((copy) => (
          <div className={styles.ribbonGroup} key={copy}>
            {sequence.map((item, index) => (
              <div className={styles.ribbonCard} key={`${copy}-${item.id}-${index}`}>
                <ThumbVisual item={item} size="ribbon" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
