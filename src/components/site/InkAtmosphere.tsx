import styles from "./inkAtmosphere.module.css";

export default function InkAtmosphere({ paused = false }: { paused?: boolean }) {
  return (
    <div className={`${styles.atmo} ${paused ? styles.paused : ""}`} aria-hidden="true">
      <span className={styles.glowTop} />
      <span className={styles.glowLow} />
      <span className={styles.drift} />
      <span className={styles.beam} />
      <span className={styles.leak} />
      <span className={styles.sprocketL} />
      <span className={styles.sprocketR} />
      <span className={styles.vignette} />
    </div>
  );
}
