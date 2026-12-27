import Link from "next/link";
import styles from "./status.module.css";

export default function NotFound() {
  return (
    <main className={styles.statusCard}>
      <div className={styles.statusInner}>
        <p className={styles.statusCode}>404</p>
        <h1 className={styles.statusTitle}>This frame missed the cut.</h1>
        <p className={styles.statusBody}>That page isn&rsquo;t here. Head back and keep scrolling.</p>
        <div className={styles.statusActions}>
          <Link href="/" className={`${styles.statusButton} ${styles.statusButtonPrimary}`}>
            Back to Thumbforge
          </Link>
        </div>
      </div>
    </main>
  );
}
