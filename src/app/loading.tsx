import styles from "./status.module.css";

export default function Loading() {
  return (
    <div className={styles.page} aria-busy="true" aria-label="Loading Thumbforge">
      <div className={styles.loadingShell}>
        <div className={`${styles.skeleton} ${styles.loadingNav}`} />
        <div className={styles.loadingGrid}>
          <div>
            <div className={`${styles.skeleton} ${styles.loadingEyebrow}`} />
            <div className={`${styles.skeleton} ${styles.loadingTitle}`} />
            <div className={`${styles.skeleton} ${styles.loadingTitleShort}`} />
            <div className={`${styles.skeleton} ${styles.loadingBody}`} />
            <div className={`${styles.skeleton} ${styles.loadingBodyShort}`} />
            <div className={styles.loadingActions}>
              <div className={`${styles.skeleton} ${styles.loadingButton}`} />
              <div className={`${styles.skeleton} ${styles.loadingButton}`} />
            </div>
          </div>
          <div className={`${styles.skeleton} ${styles.loadingCover}`} />
        </div>
      </div>
    </div>
  );
}
