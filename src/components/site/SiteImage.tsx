"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { cx } from "@/lib/utils";

export default function SiteImage({
  src,
  alt,
  className,
  eager = false,
  fallbackText = "Thumbnail",
  fallbackSrc,
  style,
}: {
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
  fallbackText?: string;
  fallbackSrc?: string | string[];
  style?: CSSProperties;
}) {
  const extra = Array.isArray(fallbackSrc) ? fallbackSrc : fallbackSrc ? [fallbackSrc] : [];
  const sources = [src, ...extra].filter(Boolean);
  const [failed, setFailed] = useState(false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setFailed(false);
    setIndex(0);
  }, [src]);

  const active = sources[index];

  if (!active || failed) {
    return (
      <span className={cx(className, "tfImageFallback")} role="img" aria-label={`${alt} (preview unavailable)`} style={style}>
        {fallbackText}
      </span>
    );
  }

  return (
    <img
      src={active}
      alt={alt}
      width={1280}
      height={720}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      className={className}
      style={style}
      onError={() => {
        if (index + 1 < sources.length) setIndex(index + 1);
        else setFailed(true);
      }}
    />
  );
}
