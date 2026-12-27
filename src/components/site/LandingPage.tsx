"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import dynamic from "next/dynamic";
import type { SiteContent, WorkItem } from "@/lib/types";
import { initScroll, realignHash } from "@/lib/scroll";
import CameraStage from "./CameraStage";
import GlossCursor from "./GlossCursor";
import InkClosing from "./InkClosing";
import InkFilmBand from "./InkFilmBand";
import InkGrowth from "./InkGrowth";
import InkProcess from "./InkProcess";
import InkProof from "./InkProof";
import InkReveal from "./InkReveal";
import InkWork from "./InkWork";
const InkWorkDialog = dynamic(() => import("./InkWorkDialog"), { ssr: false });
import LensHero from "./LensHero";
import LensIntro from "./LensIntro";
import PaperChrome from "./PaperChrome";
import PrismBackdrop from "./PrismBackdrop";
import ink from "./ink.module.css";
import styles from "./inkPage.module.css";

const SITE_BG = "#06070C";

export default function LandingPage({ content }: { content: SiteContent }) {
  const { settings } = content;
  const [introOpen, setIntroOpen] = useState(settings.intro !== false);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  useEffect(() => {
    const html = document.documentElement;
    const prevBody = document.body.style.background;
    const prevHtml = html.style.background;
    document.body.classList.add("risoBody");
    document.body.style.background = SITE_BG;
    html.style.background = SITE_BG;
    return () => {
      document.body.classList.remove("risoBody");
      document.body.style.background = prevBody;
      html.style.background = prevHtml;
    };
  }, []);

  useEffect(() => initScroll(), []);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-cam-section]"));
    if (!sections.length || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) entry.target.setAttribute("data-inview", "true");
          else entry.target.removeAttribute("data-inview");
        }
      },
      { rootMargin: "140px 0px" },
    );
    sections.forEach((section) => io.observe(section));
    return () => io.disconnect();
  }, []);

  const introWasOpen = useRef(false);
  useEffect(() => {
    if (introOpen) {
      introWasOpen.current = true;
      return;
    }
    if (!introWasOpen.current) return;
    introWasOpen.current = false;
    const raf = requestAnimationFrame(() => realignHash());
    return () => cancelAnimationFrame(raf);
  }, [introOpen]);

  const visibleWork = useMemo(() => content.work.filter((w) => w.visible !== false), [content.work]);

  const strip = useMemo(() => {
    const withImage = visibleWork.filter((w) => w.image);
    const ordered = [...withImage.filter((w) => w.featured), ...withImage.filter((w) => !w.featured)];
    const seen = new Set<string>();
    const out: WorkItem[] = [];
    for (const item of ordered) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      out.push(item);
      if (out.length >= 22) break;
    }
    return out;
  }, [visibleWork]);

  const openItem = (item: WorkItem) => {
    const idx = visibleWork.findIndex((w) => w.id === item.id);
    if (idx >= 0) setOpenIndex(idx);
  };

  const closeDialog = () => setOpenIndex(null);

  const stepDialog = (delta: number) => {
    setOpenIndex((prev) => {
      if (prev === null || !visibleWork.length) return prev;
      return (prev + delta + visibleWork.length) % visibleWork.length;
    });
  };

  const dialogOpen = openIndex !== null && Boolean(visibleWork[openIndex]);
  const covered = introOpen || dialogOpen;

  return (
    <div className={`${ink.site} ink`} data-intro={introOpen ? "true" : undefined}>
      <CameraStage paused={introOpen}>
        <div className={styles.content} inert={covered ? true : undefined} aria-hidden={covered ? true : undefined}>
          <PrismBackdrop />

          <PaperChrome settings={settings} />

          <main>
            <LensHero
              settings={settings}
              strip={strip}
              counts={{
                work: visibleWork.length,
                proof: content.youtube.length,
                reveals: content.comparisons.length,
              }}
              onOpen={openItem}
              paused={introOpen}
            />
            {settings.showReveals === false ? null : <InkReveal comparisons={content.comparisons} />}
            <InkFilmBand items={strip.slice(0, 10)} reverse onOpen={openItem} duration={34} />
            <InkProof youtube={content.youtube} siteName={settings.siteName} />
            <InkProcess />
            <InkGrowth />
            <InkWork work={visibleWork} onOpen={openItem} />
          </main>

          <InkClosing settings={settings} />
        </div>

        <AnimatePresence>
          {openIndex !== null && visibleWork[openIndex] ? (
            <InkWorkDialog items={visibleWork} index={openIndex} onClose={closeDialog} onStep={stepDialog} />
          ) : null}
        </AnimatePresence>
      </CameraStage>

      <GlossCursor settings={settings} />
      <LensIntro
        logo={settings.logo}
        siteName={settings.siteName}
        frames={strip.slice(0, 7).map((item) => item.image)}
        enabled={settings.intro !== false}
        onOpenChange={setIntroOpen}
      />
    </div>
  );
}
