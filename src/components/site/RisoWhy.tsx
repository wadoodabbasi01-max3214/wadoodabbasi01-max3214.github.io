"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { Star } from "lucide-react";
import type { ClientReview } from "@/lib/types";
import { DEMO_REVIEWS, averageRating } from "@/lib/fixtures";
import forge from "./riso.module.css";
import styles from "./risoWhy.module.css";
import RisoTitle from "./RisoTitle";

const REASONS = [
  { title: "One idea per thumbnail", text: "If it needs a caption to make sense, it is not done." },
  { title: "Two angles to test", text: "Real options, not the same picture twice." },
  { title: "Built for your niche", text: "Your title, your audience, the feed around you." },
  { title: "Fast, direct feedback", text: "One thread. Quick answers. No agency layers." },
];

function Stars({ value }: { value: number }) {
  return (
    <span className={styles.stars} aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} size={16} aria-hidden="true" fill={i < Math.round(value) ? "currentColor" : "none"} strokeWidth={1.8} />
      ))}
    </span>
  );
}

export default function RisoWhy({ reviews = DEMO_REVIEWS }: { reviews?: ClientReview[] }) {
  const list = reviews && reviews.length ? reviews : DEMO_REVIEWS;
  const rating = useMemo(() => averageRating(list) || 5, [list]);
  const strip = useMemo(() => [...list, ...list], [list]);

  return (
    <section className={`${forge.section} ${styles.why}`} id="why" data-zone>
      <span className={`${forge.reg} ${styles.regA}`} aria-hidden="true" />
      <div className={forge.container}>
        <div className={styles.headRow}>
          <div className={forge.head}>
            <span className={forge.eyebrow}>
              <span className={forge.eyebrowNo}>05</span> Why Thumbforge
            </span>
            <RisoTitle text="Why creators" accent="come back." className={styles.title} />
          </div>
          <p className={styles.aside}>No guesswork. Just clicks.</p>
        </div>

        <div className={styles.whyGrid}>
          <motion.aside
            className={styles.scoreCard}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className={styles.scoreHalo} aria-hidden="true" />
            <span className={styles.scoreSticker} aria-hidden="true">
              5 ★
              <br />
              service
            </span>
            <span className={styles.scoreLabel}>Client rating</span>
            <span className={styles.scoreNum}>
              {rating.toFixed(1)}
              <em>.</em>
            </span>
            <span className={styles.scoreOut}>out of 5</span>
            <Stars value={rating} />
            <p className={styles.scoreNote}>Based on {list.length} client reviews.</p>
          </motion.aside>

          <ul className={styles.reasons}>
            {REASONS.map((reason, i) => (
              <motion.li
                key={reason.title}
                className={styles.reason}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.55, delay: i * 0.07, ease: [0.22, 1, 0.36, 1] }}
              >
                <span className={styles.reasonNo} aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className={styles.reasonTitle}>{reason.title}</h3>
                  <p className={styles.reasonText}>{reason.text}</p>
                </div>
              </motion.li>
            ))}
          </ul>
        </div>
      </div>

      <div className={styles.marquee} aria-label="What clients say">
        <div className={styles.marqueeTrack}>
          {strip.map((review, i) => (
            <figure key={`${review.name}-${i}`} className={styles.quote} aria-hidden={i >= list.length ? "true" : undefined}>
              <div className={styles.quoteTop}>
                <Stars value={review.rating} />
                <span className={styles.quoteMark} aria-hidden="true">
                  “
                </span>
              </div>
              <blockquote className={styles.quoteText}>{review.quote}</blockquote>
              <figcaption className={styles.quoteWho}>
                <span className={styles.quoteAvatar} aria-hidden="true">
                  {review.name.slice(0, 1)}
                </span>
                <span>
                  <span className={styles.quoteName}>{review.name}</span>
                  <span className={styles.quoteRole}>{review.role}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
