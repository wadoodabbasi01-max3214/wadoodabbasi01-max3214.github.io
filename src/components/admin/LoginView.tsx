"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { ArrowUpRight, LockKeyhole } from "lucide-react";
import BrandMark from "@/components/BrandMark";
import { cx } from "@/lib/utils";
import { Spinner } from "./admin-ui";
import styles from "./admin.module.css";

export default function LoginView({
  defaultPasscode,
  locked,
  onLogin,
}: {
  defaultPasscode: boolean;
  locked: boolean;
  onLogin: (password: string) => Promise<string | null>;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const message = await onLogin(password);
    setBusy(false);
    if (message) {
      setError(message);
      setPassword("");
      inputRef.current?.focus();
    }
  };

  return (
    <main className={styles.loginWrap}>
      <div className={styles.loginCard}>
        <span className={styles.loginMark}>
          <BrandMark size={44} />
        </span>
        <p className={styles.loginEyebrow}>Thumbforge studio</p>
        <h1 className={styles.loginTitle}>The stage is yours.</h1>
        <p className={styles.loginBody}>
          Sign in with your studio passcode to upload thumbnails, update YouTube proof, tune the
          before/after reveals and restyle the whole site.
        </p>

        <form className={styles.loginForm} onSubmit={submit} noValidate>
          <label className={styles.label} htmlFor="studio-passcode">
            Studio passcode
          </label>
          <input
            id="studio-passcode"
            ref={inputRef}
            className={cx(styles.input, error && styles.inputError)}
            type="password"
            value={password}
            autoComplete="current-password"
            placeholder="Enter your passcode"
            aria-invalid={error ? "true" : undefined}
            aria-describedby={error ? "login-error" : undefined}
            onChange={(event) => setPassword(event.target.value)}
            disabled={busy || locked}
          />
          {error ? (
            <p id="login-error" className={styles.formError} role="alert">
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            className={styles.primaryBtn}
            disabled={busy || locked || password.length === 0}
          >
            {busy ? <Spinner /> : <LockKeyhole size={16} aria-hidden="true" />}
            {busy ? "Checking…" : "Enter the studio"}
          </button>
        </form>

        {locked ? (
          <div className={styles.hintBox} role="status">
            <p>
              <strong>Studio sign-in is locked on this host.</strong> Add an <code>ADMIN_PASSWORD</code>{" "}
              environment variable in your hosting settings (Vercel → Settings → Environment Variables),
              redeploy, then reload this page. The public site stays live; only the studio is closed.
            </p>
          </div>
        ) : defaultPasscode ? (
          <div className={styles.hintBox}>
            <p>
              <strong>Starter passcode: thumbfolio.</strong> It only protects this preview. Before
              hosting, set the ADMIN_PASSWORD secret so the studio stays yours.
            </p>
          </div>
        ) : null}

        <Link href="/" className={styles.loginBack}>
          View the live site
          <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </main>
  );
}
