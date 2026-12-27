"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Eye, Link2, TrendingUp, X } from "lucide-react";
import type { WorkItem } from "@/lib/types";
import ThumbVisual from "./ThumbVisual";
import styles from "./site.module.css";

export default function CaseDialog({
  work,
  index,
  total,
  onClose,
  onStep,
}: {
  work: WorkItem | null;
  index: number;
  total: number;
  onClose: () => void;
  onStep: (direction: number) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [work?.id]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2200);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copyLink = async () => {
    if (!work) return;
    const url = `${window.location.origin}/?case=${encodeURIComponent(work.id)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      return;
    } catch {
      // Fall through to the selection-based copy for browsers that block the clipboard API.
    }
    const area = document.createElement("textarea");
    area.value = url;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    document.body.removeChild(area);
    if (ok) setCopied(true);
    else window.prompt("Copy this case link", url);
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (work && !dialog.open) {
      dialog.showModal();
      document.body.style.overflow = "hidden";
    } else if (!work && dialog.open) {
      dialog.close();
    }
  }, [work]);

  useEffect(() => {
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  const handleClose = () => {
    document.body.style.overflow = "";
    onClose();
  };

  const handleBackdrop = (event: React.MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      className={styles.caseDialog}
      onClose={handleClose}
      onClick={handleBackdrop}
      aria-labelledby="case-title"
    >
      {work ? (
        <div className={styles.casePanel} key={work.id}>
          <button type="button" className={styles.caseClose} onClick={() => dialogRef.current?.close()} aria-label="Close case study" autoFocus>
            <X size={20} aria-hidden="true" />
          </button>

          <div className={styles.caseMedia}>
            <ThumbVisual item={work} size="dialog" eager />
          </div>

          <div className={styles.caseBody}>
            <span className={styles.caseCategory}>{work.category}</span>
            <h2 id="case-title" className={styles.caseTitle}>
              {work.title}
            </h2>
            <p className={styles.caseDescription}>
              {work.description || "A thumbnail built to earn the click."}
            </p>

            {work.result || work.views ? (
              <dl className={styles.caseStats}>
                {work.result ? (
                  <div>
                    <dt>
                      <TrendingUp size={14} aria-hidden="true" />
                      Click-through
                    </dt>
                    <dd>{work.result}</dd>
                  </div>
                ) : null}
                {work.views ? (
                  <div>
                    <dt>
                      <Eye size={14} aria-hidden="true" />
                      Views
                    </dt>
                    <dd>{work.views}</dd>
                  </div>
                ) : null}
              </dl>
            ) : null}

            <button type="button" className={styles.caseCopy} onClick={copyLink} aria-live="polite">
              {copied ? <Check size={15} aria-hidden="true" /> : <Link2 size={15} aria-hidden="true" />}
              {copied ? "Link copied" : "Copy link to this case"}
            </button>

            <div className={styles.caseNav}>
              <button
                type="button"
                className={styles.caseStep}
                onClick={() => onStep(-1)}
                aria-label="Previous thumbnail"
                disabled={total < 2}
              >
                <ChevronLeft size={20} aria-hidden="true" />
              </button>
              <span className={styles.caseCount} aria-live="polite">
                {String(index + 1).padStart(2, "0")} <i>/</i> {String(total).padStart(2, "0")}
              </span>
              <button
                type="button"
                className={styles.caseStep}
                onClick={() => onStep(1)}
                aria-label="Next thumbnail"
                disabled={total < 2}
              >
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
