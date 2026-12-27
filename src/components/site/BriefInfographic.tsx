"use client";

import { Image as ImageIcon, Lightbulb, Type } from "lucide-react";
import styles from "./briefInfographic.module.css";

export default function BriefInfographic({ images }: { images: string[] }) {
  const shots = images.slice(0, 3);
  return (
    <div className={styles.infographic} role="img" aria-label="Brief infographic: pictures, title and text, inspiration">
      <span className={styles.glowA} aria-hidden="true" />
      <span className={styles.glowB} aria-hidden="true" />
      <span className={styles.rail} aria-hidden="true" />

      <div className={`${styles.row} ${styles.rowOne}`}>
        <span className={styles.node}>
          <ImageIcon size={15} strokeWidth={2.2} aria-hidden="true" />
        </span>
        <span className={styles.label}>Pictures</span>
        <span className={styles.shots}>
          {shots.length
            ? shots.map((src, i) => (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img key={`${src}-${i}`} src={src} alt="" draggable={false} className={styles.shot} style={{ ["--i" as string]: i }} />
              ))
            : null}
        </span>
      </div>

      <div className={`${styles.row} ${styles.rowTwo}`}>
        <span className={styles.node}>
          <Type size={15} strokeWidth={2.2} aria-hidden="true" />
        </span>
        <span className={styles.label}>Title &amp; Text</span>
        <span className={styles.titleMock} aria-hidden="true">
          <b>Aa</b>
          <i />
          <i />
        </span>
      </div>

      <div className={`${styles.row} ${styles.rowThree}`}>
        <span className={styles.node}>
          <Lightbulb size={15} strokeWidth={2.2} aria-hidden="true" />
        </span>
        <span className={styles.label}>Inspiration</span>
        <span className={styles.idea} aria-hidden="true">
          <i />
          <i />
          <i />
          <span className={styles.bulb} />
        </span>
      </div>
    </div>
  );
}
