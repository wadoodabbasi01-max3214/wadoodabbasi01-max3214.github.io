"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { ArrowRight, Check, MessageSquare, Search, Sparkles, UploadCloud, Wand2 } from "lucide-react";
import type { WorkItem } from "@/lib/types";
import shared from "./shared.module.css";
import styles from "./process.module.css";

type Step = {
  no: string;
  title: string;
  text: string;
  kind: "brief" | "research" | "concepts" | "craft" | "ship";
};

const STEPS: Step[] = [
  { no: "01", title: "Brief", text: "Send the video, the audience and the one goal.", kind: "brief" },
  { no: "02", title: "Research", text: "We study the niche and the thumbnails already winning the feed.", kind: "research" },
  { no: "03", title: "Concepts", text: "Two or three clear directions. You pick the boldest.", kind: "concepts" },
  { no: "04", title: "Craft", text: "Cutout, colour, contrast. Every pixel earns its place.", kind: "craft" },
  { no: "05", title: "Ship", text: "Final files in every size, ready for upload.", kind: "ship" },
];

function Visual({ kind, image, second }: { kind: Step["kind"]; image: string; second: string }) {
  if (kind === "brief") {
    return (
      <div className={`${styles.visual} ${styles.visualBrief}`}>
        <div className={styles.thumbSm}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="" loading="lazy" draggable={false} />
        </div>
        <div className={styles.bubble}>
          <MessageSquare size={15} aria-hidden="true" />
          <span>Topic + goal: more clicks</span>
        </div>
        <div className={`${styles.bubble} ${styles.bubbleAlt}`}>
          <span>Audience: builders</span>
        </div>
      </div>
    );
  }
  if (kind === "research") {
    return (
      <div className={`${styles.visual} ${styles.visualResearch}`}>
        <div className={styles.searchBar}>
          <Search size={15} aria-hidden="true" />
          <span>thumbnails in your niche</span>
        </div>
        <div className={styles.bars} aria-hidden="true">
          <i style={{ height: "38%" }} />
          <i style={{ height: "62%" }} />
          <i style={{ height: "48%" }} />
          <i style={{ height: "84%" }} />
          <i style={{ height: "70%" }} />
          <i style={{ height: "94%" }} />
        </div>
        <div className={styles.focusRing} aria-hidden="true" />
      </div>
    );
  }
  if (kind === "concepts") {
    return (
      <div className={`${styles.visual} ${styles.visualConcepts}`}>
        <div className={styles.conceptA}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="" loading="lazy" draggable={false} />
          <span className={styles.pick}>Pick</span>
        </div>
        <div className={styles.conceptB}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={second} alt="" loading="lazy" draggable={false} />
        </div>
        <Wand2 className={styles.wandIcon} size={18} aria-hidden="true" />
      </div>
    );
  }
  if (kind === "craft") {
    return (
      <div className={`${styles.visual} ${styles.visualCraft}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt="" loading="lazy" draggable={false} />
        <span className={styles.loupe} aria-hidden="true" />
        <span className={styles.swatches} aria-hidden="true">
          <i style={{ background: "#0071e3" }} />
          <i style={{ background: "#24b8ff" }} />
          <i style={{ background: "#6b5cff" }} />
          <i style={{ background: "#ffb38a" }} />
          <i style={{ background: "#10131a" }} />
        </span>
      </div>
    );
  }
  return (
    <div className={`${styles.visual} ${styles.visualShip}`}>
      <div className={styles.fileChips}>
        <span>1280 × 720</span>
        <span>1920 × 1080</span>
        <span>4 MB</span>
      </div>
      <div className={styles.uploadRow}>
        <UploadCloud size={18} aria-hidden="true" />
        <span className={styles.uploadTrack}>
          <i />
        </span>
        <span className={styles.doneBadge}>
          <Check size={13} aria-hidden="true" />
          Ready
        </span>
      </div>
    </div>
  );
}

export default function ProcessSection({ work }: { work: WorkItem[] }) {
  const outerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);
  const [hiddenMask, setHiddenMask] = useState(0);

  const images = useMemo(() => {
    const list = work.map((w) => w.image).filter(Boolean);
    if (!list.length) return ["/generated/cover-finance.jpg", "/generated/cover-tech.jpg"];
    return list;
  }, [work]);

  const panels = STEPS.length + 1;

  const layout = useCallback(() => {
    const outer = outerRef.current;
    const track = trackRef.current;
    if (!outer || !track) return;
    const narrow = window.matchMedia("(max-width: 900px)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (narrow || reduce) {
      track.style.transform = "";
      if (barRef.current) barRef.current.style.transform = "scaleX(1)";
      setActive(0);
      setHiddenMask(0);
      return;
    }
    const rect = outer.getBoundingClientRect();
    const total = outer.offsetHeight - window.innerHeight;
    const p = total > 0 ? Math.max(0, Math.min(1, -rect.top / total)) : 0;
    const maxX = Math.max(0, track.scrollWidth - window.innerWidth);
    track.style.transform = `translate3d(${-p * maxX}px, 0, 0)`;
    if (barRef.current) barRef.current.style.transform = `scaleX(${Math.max(0.04, p)})`;
    const viewW = window.innerWidth;
    let mask = 0;
    let best = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    track.querySelectorAll<HTMLElement>("[data-panel]").forEach((el) => {
      const r = el.getBoundingClientRect();
      const bit = Number(el.dataset.panel);
      if (!(r.left >= -2 && r.right <= viewW + 2)) mask |= 1 << bit;
      if (bit > 0 && r.right > 0 && r.left < viewW) {
        const d = Math.abs((r.left + r.right) / 2 - viewW / 2);
        if (d < bestDist) {
          bestDist = d;
          best = bit - 1;
        }
      }
    });
    setActive((prev) => (prev === best ? prev : best));
    setHiddenMask((prev) => (prev === mask ? prev : mask));
  }, [panels]);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (!raf) {
        raf = requestAnimationFrame(() => {
          raf = 0;
          layout();
        });
      }
    };
    layout();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [layout]);

  const goTo = (index: number) => {
    const outer = outerRef.current;
    if (!outer) return;
    const narrow = window.matchMedia("(max-width: 900px)").matches;
    const targetEl = narrow ? null : document.getElementById(`step-${index + 1}`);
    if (narrow) {
      const el = document.getElementById(`step-${index}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const total = outer.offsetHeight - window.innerHeight;
    const track = trackRef.current;
    const viewW = window.innerWidth;
    const maxX = Math.max(1, (track?.scrollWidth ?? viewW) - viewW);
    const panelEl = targetEl;
    let ratio = (index + 1) / (panels - 1);
    if (panelEl && track) {
      const center = panelEl.offsetLeft + panelEl.offsetWidth / 2;
      const desired = Math.min(maxX, Math.max(0, center - viewW / 2));
      ratio = desired / maxX;
    }
    const outerTop = outer.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: outerTop + ratio * total + 2, behavior: "smooth" });
  };

  return (
    <section id="process" className={styles.section} aria-label="How it works">
      <div className={styles.outer} ref={outerRef}>
        <div className={styles.sticky}>
          <div className={styles.bgWash} aria-hidden="true" />
          <div className={styles.topBar}>
            <span className={shared.eyebrow}>
              <span className={shared.eyebrowNo}>03</span> Process
            </span>
            <div className={styles.progress}>
              <span className={styles.progressTrack}>
                <span className={styles.progressBar} ref={barRef} />
              </span>
              <span className={styles.progressNo}>
                {String(active + 1).padStart(2, "0")} / {String(STEPS.length).padStart(2, "0")}
              </span>
            </div>
          </div>

          <div className={styles.track} ref={trackRef}>
            <div
              className={styles.intro}
              data-panel="0"
              data-hidden={hiddenMask & 1 ? "true" : "false"}
            >
              <h2 className={styles.introTitle}>
                From brief
                <br />
                to <span className={shared.titleAccent}>banger.</span>
              </h2>
              <p className={styles.introLead}>Five steps. Zero guesswork.</p>
              <span className={styles.swipeHint}>
                Scroll to move
                <ArrowRight size={15} aria-hidden="true" />
              </span>
            </div>

            {STEPS.map((step, i) => (
              <article
                key={step.no}
                id={`step-${i + 1}`}
                className={styles.panel}
                data-panel={i + 1}
                data-hidden={hiddenMask & (1 << (i + 1)) ? "true" : "false"}
                data-active={active === i ? "true" : "false"}
                style={{ "--i": i } as CSSProperties}
              >
                <div className={styles.panelHead}>
                  <span className={styles.stepNo}>{step.no}</span>
                  <Sparkles size={16} className={styles.spark} aria-hidden="true" />
                </div>
                <h3 className={styles.stepTitle}>{step.title}</h3>
                <p className={styles.stepText}>{step.text}</p>
                <Visual
                  kind={step.kind}
                  image={images[i % images.length]}
                  second={images[(i + 3) % images.length]}
                />
              </article>
            ))}
          </div>

          <div className={styles.dots} role="tablist" aria-label="Jump to a process step">
            {STEPS.map((step, i) => (
              <button
                key={step.no}
                type="button"
                role="tab"
                aria-selected={active === i}
                aria-label={`Step ${step.no}: ${step.title}`}
                className={styles.dot}
                data-active={active === i ? "true" : "false"}
                onClick={() => goTo(i)}
              >
                <i />
                <span>{step.title}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
