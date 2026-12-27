"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { CheckCircle2, Send } from "lucide-react";
import styles from "./site.module.css";

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "sent" } | { kind: "error"; message: string };

export default function ContactForm({ email }: { email: string }) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      message: String(data.get("message") ?? ""),
      website: String(data.get("website") ?? ""),
    };
    setStatus({ kind: "sending" });
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!response.ok || !result.ok) {
        setStatus({ kind: "error", message: result.error || "The message could not be sent. Try email instead." });
        return;
      }
      form.reset();
      setStatus({ kind: "sent" });
    } catch {
      setStatus({ kind: "error", message: "Check your connection and try again, or email directly." });
    }
  };

  return (
    <form className={styles.contactForm} onSubmit={submit} noValidate={false}>
      <div className={styles.contactRow}>
        <label className={styles.contactField}>
          <span>Name</span>
          <input name="name" type="text" autoComplete="name" required minLength={2} maxLength={80} />
        </label>
        <label className={styles.contactField}>
          <span>Email</span>
          <input name="email" type="email" autoComplete="email" required maxLength={160} />
        </label>
      </div>
      <label className={styles.contactField}>
        <span>What are you working on?</span>
        <textarea name="message" rows={4} required minLength={10} maxLength={2000} />
      </label>
      <label className={styles.contactHoneypot} aria-hidden="true">
        Website
        <input name="website" type="text" tabIndex={-1} autoComplete="off" />
      </label>
      <div className={styles.contactFooter}>
        <button type="submit" className={styles.contactSubmit} disabled={status.kind === "sending"}>
          {status.kind === "sent" ? <CheckCircle2 size={17} aria-hidden="true" /> : <Send size={17} aria-hidden="true" />}
          {status.kind === "sending" ? "Sending…" : status.kind === "sent" ? "Message sent" : "Send message"}
        </button>
        <p className={styles.contactStatus} role="status" aria-live="polite">
          {status.kind === "sent" ? "Thanks — I got it and will reply by email." : null}
          {status.kind === "error" ? (
            <>
              {status.message}{" "}
              <a href={`mailto:${email}`}>{email}</a>
            </>
          ) : null}
        </p>
      </div>
    </form>
  );
}
