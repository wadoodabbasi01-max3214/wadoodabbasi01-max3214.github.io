"use client";

import Link from "next/link";
import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import styles from "./status.module.css";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className={styles.statusCard}>
      <div className={styles.statusInner}>
        <p className={styles.statusCode}>Oops</p>
        <h1 className={styles.statusTitle}>That frame didn&rsquo;t load.</h1>
        <p className={styles.statusBody}>
          Something interrupted the page. Try again — your thumbnails are safe.
        </p>
        <div className={styles.statusActions}>
          <button type="button" className={`${styles.statusButton} ${styles.statusButtonPrimary}`} onClick={reset}>
            <RotateCcw size={17} aria-hidden="true" />
            Try again
          </button>
          <Link href="/" className={styles.statusButton}>
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
