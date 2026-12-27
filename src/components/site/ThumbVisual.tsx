"use client";

import { useEffect, useState } from "react";
import type { WorkItem } from "@/lib/types";
import { cx } from "@/lib/utils";
import styles from "./ThumbVisual.module.css";

type ThumbSize = "hero" | "ribbon" | "dialog" | "mini";

export default function ThumbVisual({
  item,
  size = "ribbon",
  eager = false,
  chrome = true,
  className,
}: {
  item: WorkItem;
  size?: ThumbSize;
  eager?: boolean;
  chrome?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [item.image]);

  const showChrome = chrome && size !== "mini";

  return (
    <div className={cx(styles.thumb, styles[`thumb_${size}`], className)}>
      {failed ? (
        <div className={styles.thumbFallback} role="img" aria-label={`${item.title} thumbnail unavailable`}>
          <span>{item.category}</span>
          <strong>{item.headline || item.title}</strong>
        </div>
      ) : (
        <img
          src={item.image}
          alt={size === "mini" ? "" : item.alt || `${item.title} thumbnail`}
          width={1280}
          height={720}
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : "auto"}
          decoding="async"
          draggable={false}
          onError={() => setFailed(true)}
        />
      )}
      <span className={styles.thumbShade} aria-hidden="true" />
      {showChrome && item.category ? <span className={styles.thumbCat}>{item.category}</span> : null}
      {showChrome && item.result ? <span className={styles.thumbResult}>{item.result}</span> : null}
      {showChrome && item.headline ? <span className={styles.thumbHeadline}>{item.headline}</span> : null}
    </div>
  );
}
