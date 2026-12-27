"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { CheckCircle2, ImagePlus, Loader2, Send, X } from "lucide-react";
import styles from "./risoBrief.module.css";

type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "sent" }
  | { kind: "error"; message: string };

const MAX_FILES = 6;
const MAX_MB = 8;

export default function BriefForm() {
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [fileNote, setFileNote] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

  const addFiles = (picked: FileList | null) => {
    if (!picked?.length) return;
    const incoming = Array.from(picked);
    const tooBig = incoming.filter((file) => file.size > MAX_MB * 1024 * 1024);
    const images = incoming.filter((file) => file.type.startsWith("image/") && file.size <= MAX_MB * 1024 * 1024);
    setFiles((current) => {
      const merged = [...current, ...images].slice(0, MAX_FILES);
      return merged;
    });
    setFileNote(
      tooBig.length
        ? `Skipped ${tooBig.length} file${tooBig.length > 1 ? "s" : ""} over ${MAX_MB} MB.`
        : images.length === 0
          ? "Pictures only, please."
          : "",
    );
    if (inputRef.current) inputRef.current.value = "";
  };

  const removeFile = (index: number) => setFiles((current) => current.filter((_, i) => i !== index));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = {
      kind: "brief",
      email: String(data.get("email") ?? "").trim(),
      title: String(data.get("title") ?? "").trim(),
      inspiration: String(data.get("inspiration") ?? "").trim(),
      pictures: files.map((file) => file.name),
      website: String(data.get("website") ?? ""),
    };
    if (payload.title.length < 2) {
      setStatus({ kind: "error", message: "Add the video title." });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(payload.email)) {
      setStatus({ kind: "error", message: "Add an email so I can reply." });
      return;
    }
    setStatus({ kind: "sending" });
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!response.ok || !result.ok) {
        setStatus({ kind: "error", message: result.error || "Could not send the brief. Try again." });
        return;
      }
      form.reset();
      setFiles([]);
      setFileNote("");
      setStatus({ kind: "sent" });
    } catch {
      setStatus({ kind: "error", message: "Check your connection and try again." });
    }
  };

  if (status.kind === "sent") {
    return (
      <div className={`${styles.card} ${styles.done}`} role="status">
        <CheckCircle2 size={30} aria-hidden="true" />
        <h3>Brief received.</h3>
        <p>I&rsquo;ll reply with a first idea.</p>
        <button type="button" className={styles.again} onClick={() => setStatus({ kind: "idle" })}>
          Send another
        </button>
      </div>
    );
  }

  return (
    <form className={styles.card} onSubmit={submit} noValidate>
      <div className={styles.row}>
        <label className={styles.field}>
          <span>Video title</span>
          <input name="title" type="text" required minLength={2} maxLength={160} placeholder="e.g. I Tried Living on $1 a Day" />
        </label>
        <label className={styles.field}>
          <span>Your email</span>
          <input name="email" type="email" autoComplete="email" required maxLength={160} placeholder="you@email.com" />
        </label>
      </div>

      <div className={styles.field}>
        <span>Pictures</span>
        <div className={styles.drop}>
          <input
            ref={inputRef}
            id="brief-pictures"
            className={styles.fileInput}
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => addFiles(e.target.files)}
          />
          <label htmlFor="brief-pictures" className={styles.dropLabel}>
            <ImagePlus size={18} aria-hidden="true" />
            Add pictures
            <em>faces, screenshots, raw clips · up to {MAX_FILES}</em>
          </label>
          {files.length ? (
            <ul className={styles.thumbs}>
              {files.map((file, i) => (
                <li key={`${file.name}-${i}`} className={styles.thumb}>
                  {previews[i] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={previews[i]} alt={file.name} />
                  ) : null}
                  <button type="button" onClick={() => removeFile(i)} aria-label={`Remove ${file.name}`}>
                    <X size={12} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {fileNote ? <span className={styles.note}>{fileNote}</span> : null}
      </div>

      <label className={styles.field}>
        <span>Inspiration</span>
        <textarea
          name="inspiration"
          rows={3}
          maxLength={1200}
          placeholder="Links, channels, a vibe, or what the thumbnail must beat."
        />
      </label>

      <input name="website" tabIndex={-1} autoComplete="off" className={styles.trap} aria-hidden="true" />

      {status.kind === "error" ? (
        <p className={styles.error} role="alert">
          {status.message}
        </p>
      ) : null}

      <button type="submit" className={styles.submit} disabled={status.kind === "sending"}>
        {status.kind === "sending" ? (
          <>
            <Loader2 size={17} className={styles.spin} aria-hidden="true" />
            Sending
          </>
        ) : (
          <>
            Send the brief
            <Send size={16} aria-hidden="true" />
          </>
        )}
      </button>
    </form>
  );
}
