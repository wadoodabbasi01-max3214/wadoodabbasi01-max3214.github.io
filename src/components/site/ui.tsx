"use client";

import { motion, useInView, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import type { MouseEvent, PointerEvent, ReactNode } from "react";
import { cx } from "@/lib/utils";
import shared from "./shared.module.css";

export const EASE = [0.16, 1, 0.3, 1] as const;

type MagneticLinkProps = {
  href: string;
  children: ReactNode;
  className?: string;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  ariaLabel?: string;
  external?: boolean;
};

export function MagneticLink({ href, children, className, onClick, ariaLabel, external }: MagneticLinkProps) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 18, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 220, damping: 18, mass: 0.4 });

  const handleMove = (event: PointerEvent<HTMLAnchorElement>) => {
    if (reduce || event.pointerType === "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    x.set(((event.clientX - rect.left) / rect.width - 0.5) * 14);
    y.set(((event.clientY - rect.top) / rect.height - 0.5) * 9);
  };

  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.a
      href={href}
      className={cx(className)}
      style={{ x: sx, y: sy }}
      onPointerMove={handleMove}
      onPointerLeave={reset}
      onBlur={reset}
      onClick={onClick}
      aria-label={ariaLabel}
      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
    >
      {children}
    </motion.a>
  );
}

export function Reveal({
  children,
  className,
  delay = 0,
  y = 34,
  scale = 1,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  scale?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y, scale, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 0.9, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

export type TitlePart = string | { text: string; accent: boolean };

export function SplitTitle({
  id,
  parts,
  className,
  accentClassName,
  as: Tag = "h2",
}: {
  id?: string;
  parts: TitlePart[];
  className?: string;
  accentClassName?: string;
  as?: "h1" | "h2" | "h3";
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLHeadingElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -8% 0px" });
  const words: { text: string; accent: boolean }[] = [];
  parts.forEach((part) => {
    const accent = typeof part !== "string" && part.accent;
    const text = typeof part === "string" ? part : part.text;
    text
      .split(/\s+/)
      .filter(Boolean)
      .forEach((word) => words.push({ text: word, accent }));
  });

  return (
    <Tag ref={ref as never} id={id} className={className}>
      {words.map((word, index) => (
        <span key={`${word.text}-${index}`} className={shared.splitOuter}>
          <span className={shared.splitWord}>
            <motion.span
              className={cx(shared.splitWordInner, word.accent && (accentClassName ?? shared.titleAccent))}
              initial={reduce ? false : { y: "118%", rotateX: 78, opacity: 0 }}
              animate={reduce || inView ? { y: "0%", rotateX: 0, opacity: 1 } : undefined}
              transition={{ duration: 0.95, delay: 0.045 * index, ease: EASE }}
            >
              {word.text}
            </motion.span>
          </span>
          {index < words.length - 1 ? " " : null}
        </span>
      ))}
    </Tag>
  );
}

export function SectionHead({
  no,
  eyebrow,
  parts,
  lead,
  aside,
  dark = false,
  id,
}: {
  no?: string;
  eyebrow: string;
  parts: TitlePart[];
  lead?: string;
  aside?: ReactNode;
  dark?: boolean;
  id?: string;
}) {
  return (
    <div className={cx(shared.head, dark && shared.onDark)}>
      <div className={shared.headCopy}>
        <Reveal y={20}>
          <p className={shared.eyebrow}>
            {no ? <span className={shared.eyebrowNo}>{no}</span> : null}
            {eyebrow}
          </p>
        </Reveal>
        <SplitTitle id={id} parts={parts} className={shared.title} accentClassName={shared.titleAccent} />
        {lead ? (
          <Reveal delay={0.12} y={18}>
            <p className={shared.lead}>{lead}</p>
          </Reveal>
        ) : null}
      </div>
      {aside ? (
        <Reveal className={shared.aside} delay={0.18} y={16}>
          {aside}
        </Reveal>
      ) : null}
    </div>
  );
}

export function CountUp({
  value,
  decimals = 0,
  suffix = "",
  prefix = "",
  duration = 1400,
  play = true,
  className,
}: {
  value: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
  duration?: number;
  play?: boolean;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const [shown, setShown] = useState(reduce ? value : 0);
  const started = useRef(false);

  useEffect(() => {
    if (reduce) {
      setShown(value);
      return;
    }
    if (!play || !inView || started.current) return;
    started.current = true;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - t, 4);
      setShown(value * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [duration, inView, play, reduce, value]);

  return (
    <span ref={ref} className={className}>
      {prefix}
      {shown.toFixed(decimals)}
      {suffix}
    </span>
  );
}

export function Marquee({
  children,
  className,
  speed = 38,
  reverse = false,
}: {
  children: ReactNode;
  className?: string;
  speed?: number;
  reverse?: boolean;
}) {
  return (
    <div className={cx(shared.marquee, className)} aria-hidden="true">
      <div
        className={cx(shared.marqueeTrack, reverse && shared.marqueeReverse)}
        style={{ animationDuration: `${speed}s` }}
      >
        <div className={shared.marqueeGroup}>{children}</div>
        <div className={shared.marqueeGroup}>{children}</div>
      </div>
    </div>
  );
}

export function useTilt(max = 7) {
  const reduce = useReducedMotion();
  const rx = useSpring(0, { stiffness: 180, damping: 20, mass: 0.5 });
  const ry = useSpring(0, { stiffness: 180, damping: 20, mass: 0.5 });

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (reduce || event.pointerType === "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    ry.set(px * max * 2);
    rx.set(-py * max * 2);
  };

  const onPointerLeave = () => {
    rx.set(0);
    ry.set(0);
  };

  return {
    style: { rotateX: rx, rotateY: ry, transformPerspective: 950 },
    onPointerMove,
    onPointerLeave,
  };
}
