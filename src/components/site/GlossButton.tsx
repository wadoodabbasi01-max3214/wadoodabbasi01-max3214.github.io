"use client";

import { useCallback, useRef } from "react";
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";
import forge from "./riso.module.css";

type Variant = "lime" | "glass";

type Shared = {
  children: ReactNode;
  className?: string;
  variant?: Variant;
  size?: "md" | "lg";
  ariaLabel?: string;
};

type LinkProps = Shared & { href: string; onClick?: () => void; type?: never };
type ButtonProps = Shared & { href?: never; onClick?: () => void; type?: "button" | "submit" };

export default function GlossButton(props: LinkProps | ButtonProps) {
  const { children, className = "", variant = "lime", size = "md", ariaLabel } = props;
  const ref = useRef<HTMLAnchorElement | HTMLButtonElement | null>(null);
  const enteredAt = useRef(0);

  const onEnter = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch") return;
    enteredAt.current = performance.now();
  }, []);

  const onMove = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch") return;
    if (performance.now() - enteredAt.current < 140) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / Math.max(1, rect.width);
    const py = (event.clientY - rect.top) / Math.max(1, rect.height);
    el.style.setProperty("--ry", `${((px - 0.5) * 16).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${((0.5 - py) * 12).toFixed(2)}deg`);
    el.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
  }, []);

  const onLeave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--gx", "50%");
    el.style.setProperty("--gy", "24%");
  }, []);

  const cls = [
    forge.gloss,
    variant === "glass" ? forge.glossGlass : forge.glossLime,
    size === "lg" ? forge.glossLg : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (props.href !== undefined) {
    return (
      <a
        ref={(node) => {
          ref.current = node;
        }}
        href={props.href}
        className={cls}
        aria-label={ariaLabel}
        onClick={props.onClick}
        onPointerEnter={onEnter}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
      >
        {children}
      </a>
    );
  }

  return (
    <button
      ref={(node) => {
        ref.current = node;
      }}
      type={props.type || "button"}
      className={cls}
      aria-label={ariaLabel}
      onClick={props.onClick}
      onPointerEnter={onEnter}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      {children}
    </button>
  );
}
