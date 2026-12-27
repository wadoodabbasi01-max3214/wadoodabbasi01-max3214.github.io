import styles from "./prismBackdrop.module.css";

export default function PrismBackdrop() {
  return (
    <div className={styles.layer} aria-hidden="true">
      <div className={styles.auraA} />
      <div className={styles.auraB} />
      <div className={styles.auraC} />
      <div className={styles.grid} />
      <div className={styles.vignette} />
    </div>
  );
}
