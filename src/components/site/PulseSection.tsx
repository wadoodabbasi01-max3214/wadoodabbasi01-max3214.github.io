"use client";

import ink from "./ink.module.css";
import HeroDashboard from "./HeroDashboard";
import InkTitle from "./InkTitle";
import styles from "./pulseSection.module.css";

export default function PulseSection() {
  return (
    <section id="pulse" className={`${ink.section} ${styles.section}`} aria-label="Channel pulse">
      <div className={`${ink.container} ${styles.inner}`}>
        <div className={styles.head}>
          <InkTitle text="Numbers that climb." />
        </div>
        <div className={styles.panel}>
          <HeroDashboard play />
        </div>
      </div>
    </section>
  );
}
