"use client";

import { useCallback } from "react";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, PointerEvent } from "react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import ink from "./ink.module.css";

type Variant = "accent" | "ghost";
type Size = "sm" | "md" | "lg";

type Common = {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: React.ReactNode;
};

type AsButton = Common &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> & { href?: undefined };
type AsLink = Common &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "className" | "children"> & { href: string };

function useTilt(reduce: boolean) {
  return useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (reduce || event.pointerType === "touch") return;
      const el = event.currentTarget;
      const rect = el.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;
      el.style.setProperty("--ry", `${((px - 0.5) * 14).toFixed(2)}deg`);
      el.style.setProperty("--rx", `${((0.5 - py) * 14).toFixed(2)}deg`);
      el.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
      el.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
    },
    [reduce],
  );
}

function resetTilt(event: PointerEvent<HTMLElement>) {
  const el = event.currentTarget;
  el.style.setProperty("--ry", "0deg");
  el.style.setProperty("--rx", "0deg");
}

export default function InkButton(props: AsButton | AsLink) {
  const { variant = "accent", size = "md", className = "", children, href, ...rest } = props;
  const reduce = Boolean(useReducedMotion());
  const tilt = useTilt(reduce);
  const cls = [
    ink.btn,
    variant === "accent" ? ink.btnAccent : ink.btnGhost,
    size === "sm" ? ink.btnSm : size === "lg" ? ink.btnLg : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  const camProps = {
    "data-cam-focus": "cta",
  };

  if (typeof href === "string") {
    return (
      <a
        href={href}
        className={cls}
        onPointerMove={tilt}
        onPointerLeave={resetTilt}
        {...camProps}
        {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}
      >
        {children}
      </a>
    );
  }

  return (
    <button
      type="button"
      className={cls}
      onPointerMove={tilt}
      onPointerLeave={resetTilt}
      {...camProps}
      {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)}
    >
      {children}
    </button>
  );
}
