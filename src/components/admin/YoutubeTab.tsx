"use client";

import { useState } from "react";
import type { ChangeEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  FileText,
  Link2,
  ListPlus,
  Plus,
  Trash2,
  TrendingUp,
  Upload,
  PlaySquare,
} from "lucide-react";
import { YOUTUBE_LINKS_FILE } from "@/lib/inbox";
import type { UploadResult, WorkItem, YoutubeItem } from "@/lib/types";
import { cx } from "@/lib/utils";
import { formatCtr, formatViewCount, normalizeYoutubeUrl } from "@/lib/youtube";
import { Field, SectionHead, Spinner, Switch } from "./admin-ui";
import styles from "./admin.module.css";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_BYTES = 8 * 1024 * 1024;

type YoutubeTabProps = {
  items: YoutubeItem[];
  work: WorkItem[];
  patchItem: (id: string, patch: Partial<YoutubeItem>) => void;
  addItem: () => void;
  removeItem: (id: string) => void;
  moveItem: (id: string, direction: -1 | 1) => void;
  uploadImage: (file: File) => Promise<UploadResult>;
  onNotify: (message: string, tone?: "success" | "error") => void;
  onImportLinks?: (text: string) => Promise<void>;
  onImportLinksFile?: () => Promise<void>;
};

function numberFromInput(value: string): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export default function YoutubeTab({
  items,
  work,
  patchItem,
  addItem,
  removeItem,
  moveItem,
  uploadImage,
  onNotify,
  onImportLinks,
  onImportLinksFile,
}: YoutubeTabProps) {
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [bulkText, setBulkText] = useState("");
  const [bulkBusy, setBulkBusy] = useState<"paste" | "file" | null>(null);
  const handlePasteImport = async () => {
    if (!onImportLinks || bulkBusy !== null || !bulkText.trim()) return;
    setBulkBusy("paste");
    try {
      await onImportLinks(bulkText);
    } finally {
      setBulkBusy(null);
    }
  };
  const handleFileImport = async () => {
    if (!onImportLinksFile || bulkBusy !== null) return;
    setBulkBusy("file");
    try {
      await onImportLinksFile();
    } finally {
      setBulkBusy(null);
    }
  };

  const workImages = Array.from(new Set(work.map((item) => item.image).filter(Boolean)));
  const fallbackImage = workImages[0] ?? "/generated/cover-finance.jpg";
  const visibleCount = items.filter((item) => item.visible).length;

  const importFromUrl = async (item: YoutubeItem) => {
    const clean = item.videoUrl.trim();
    if (!normalizeYoutubeUrl(clean)) {
      onNotify("Paste a full youtube.com/watch, youtu.be or Shorts video link first.", "error");
      return;
    }
    setImportingId(item.id);
    try {
      const response = await fetch("/api/admin/youtube", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: clean }),
      });
      const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
      if (!response.ok) {
        onNotify(typeof data.error === "string" ? data.error : "That video could not be imported.", "error");
        return;
      }
      const patch: Partial<YoutubeItem> = {};
      if (typeof data.videoUrl === "string") patch.videoUrl = data.videoUrl;
      if (typeof data.title === "string" && data.title.trim()) patch.title = data.title;
      if (typeof data.channel === "string" && data.channel.trim()) patch.channel = data.channel;
      if (typeof data.image === "string" && data.image.trim()) patch.image = data.image;
      if (typeof data.views === "number" && Number.isFinite(data.views)) patch.views = data.views;
      if (typeof data.likes === "number" && Number.isFinite(data.likes)) patch.likes = data.likes;
      if (typeof data.duration === "string" && /^\d{1,3}:\d{2}$/.test(data.duration)) patch.duration = data.duration;
      if (typeof data.published === "string" && data.published.trim()) patch.published = data.published;
      if (Object.keys(patch).length > 0) patchItem(item.id, patch);

      const gathered = [
        patch.title ? "title" : null,
        patch.channel ? "channel" : null,
        patch.image ? "thumbnail" : null,
        typeof patch.views === "number" ? "views" : null,
        typeof patch.likes === "number" ? "likes" : null,
      ].filter(Boolean);
      if (gathered.length > 0) {
        onNotify(
          `Imported ${gathered.join(", ")}. CTR still comes from YouTube Studio — type it below.`,
        );
      } else {
        onNotify(
          "Video link saved. YouTube could not be reached for auto-fill — choose the thumbnail and add views and CTR below.",
        );
      }
    } catch {
      onNotify("Could not reach the importer. The link is saved — add the details below.", "error");
    } finally {
      setImportingId(null);
    }
  };

  const uploadForItem = async (id: string, event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      onNotify("Use a JPG, PNG, WebP or AVIF image.", "error");
      return;
    }
    if (file.size > MAX_BYTES) {
      onNotify("That file is over 8 MB.", "error");
      return;
    }
    setUploadingId(id);
    const result = await uploadImage(file);
    setUploadingId(null);
    if ("error" in result) {
      onNotify(result.error, "error");
      return;
    }
    patchItem(id, { image: result.url });
    onNotify("YouTube thumbnail image replaced.");
  };

  return (
    <div>
      <SectionHead
        index="02"
        title="YouTube proof"
        description="24 proof slots are ready. Paste a YouTube link and the public page pulls that video's real thumbnail, title and views from the link. CTR is not public, so type it from YouTube Studio. Starter rows are demo numbers — replace them with your own videos."
      />

      <div className={styles.ytProofBar}>
        <div className={styles.ytProofSummary}>
          <span>
            <strong>{visibleCount}</strong> live on the shelf
          </span>
          <span>
            <strong>{items.length}</strong> total slots
          </span>
          <span className={styles.ytProofHint}>
            Sort order on the site: Most viewed, Highest CTR and Most liked.
          </span>
        </div>
        <button type="button" className={styles.primaryBtn} onClick={addItem} disabled={items.length >= 60}>
          <Plus size={16} aria-hidden="true" />
          Add slot
        </button>
      </div>

      {onImportLinks || onImportLinksFile ? (
        <div className={cx(styles.inboxCard, styles.inboxCardStack)}>
          <div className={styles.inboxBody}>
            <strong className={styles.inboxTitle}>Add many videos from links</strong>
            <p className={styles.inboxHint}>
              One link per line — watch, youtu.be or Shorts. Videos already on the shelf are skipped, and each one fills
              in its thumbnail, title and views by itself.
            </p>
            {onImportLinks ? (
              <>
                <label className={styles.srOnly} htmlFor="yt-bulk-links">
                  YouTube links, one per line
                </label>
                <textarea
                  id="yt-bulk-links"
                  className={styles.inboxTextarea}
                  rows={3}
                  spellCheck={false}
                  placeholder={"https://www.youtube.com/watch?v=…\nhttps://youtu.be/…"}
                  value={bulkText}
                  onChange={(event) => setBulkText(event.target.value)}
                />
              </>
            ) : null}
            <div className={styles.inboxActions}>
              {onImportLinks ? (
                <button
                  type="button"
                  className={styles.primaryBtn}
                  onClick={handlePasteImport}
                  disabled={bulkBusy !== null || !bulkText.trim()}
                >
                  {bulkBusy === "paste" ? (
                    <>
                      <Spinner size={14} /> Importing…
                    </>
                  ) : (
                    <>
                      <ListPlus size={15} aria-hidden="true" /> Import pasted links
                    </>
                  )}
                </button>
              ) : null}
              {onImportLinksFile ? (
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={handleFileImport}
                  disabled={bulkBusy !== null}
                >
                  {bulkBusy === "file" ? (
                    <>
                      <Spinner size={14} /> Reading file…
                    </>
                  ) : (
                    <>
                      <FileText size={15} aria-hidden="true" /> Import from {YOUTUBE_LINKS_FILE}
                    </>
                  )}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {items.length === 0 ? (
        <div className={styles.emptyPane}>
          <span className={styles.emptyPaneIcon} aria-hidden="true">
            <PlaySquare size={24} />
          </span>
          <h3>No proof slots yet</h3>
          <p>Add a slot, paste its YouTube link and the shelf fills the thumbnail, title and views in by itself.</p>
          <button type="button" className={styles.primaryBtn} onClick={addItem}>
            <Plus size={16} aria-hidden="true" />
            Add slot
          </button>
        </div>
      ) : (
        <div className={styles.ytEditorList}>
          {items.map((item, index) => {
            const rawUrl = item.videoUrl.trim();
            const urlValid = rawUrl === "" || normalizeYoutubeUrl(rawUrl) !== null;
            const uploading = uploadingId === item.id;
            const importing = importingId === item.id;
            const imageOptions = Array.from(new Set([item.image, ...workImages, fallbackImage].filter(Boolean)));
            const previewTitle = item.title || "Untitled video";
            return (
              <article
                className={styles.ytEditorCard}
                key={item.id}
                aria-label={`YouTube proof ${index + 1}: ${previewTitle}`}
              >
                <header className={styles.revealCardHead}>
                  <div>
                    <p className={styles.sectionIndex}>Slot {String(index + 1).padStart(2, "0")}</p>
                    <h3 className={styles.revealCardTitle}>{previewTitle}</h3>
                  </div>
                  <div className={styles.ytEditorActions}>
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      onClick={() => moveItem(item.id, -1)}
                      disabled={index === 0}
                      aria-label="Move video up"
                    >
                      <ArrowUp size={14} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      onClick={() => moveItem(item.id, 1)}
                      disabled={index === items.length - 1}
                      aria-label="Move video down"
                    >
                      <ArrowDown size={14} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className={cx(styles.secondaryBtn, styles.dangerGhost)}
                      onClick={() => setConfirmRemoveId(confirmRemoveId === item.id ? null : item.id)}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                </header>

                {confirmRemoveId === item.id ? (
                  <div className={styles.confirmRow} role="alert">
                    Remove this video from the YouTube proof shelf?
                    <button
                      type="button"
                      className={cx(styles.secondaryBtn, styles.dangerBtn)}
                      onClick={() => {
                        removeItem(item.id);
                        setConfirmRemoveId(null);
                      }}
                    >
                      Yes, remove
                    </button>
                    <button type="button" className={styles.secondaryBtn} onClick={() => setConfirmRemoveId(null)}>
                      Keep it
                    </button>
                  </div>
                ) : null}

                <div className={styles.ytEditorBody}>
                  <div className={styles.ytEditorPreview}>
                    <div className={styles.ytEditorThumb}>
                      <img src={item.image} alt="" width={1280} height={720} />
                      <span>{item.duration || "00:00"}</span>
                    </div>
                    <div className={styles.ytEditorStats}>
                      <span>
                        <Eye size={13} aria-hidden="true" />
                        {formatViewCount(item.views)} views
                      </span>
                      <span>
                        <TrendingUp size={13} aria-hidden="true" />
                        {formatCtr(item.ctr)} CTR
                      </span>
                    </div>
                    <p className={styles.ytPreviewNote}>
                      Live card preview. Views and CTR here match the public shelf after you publish.
                    </p>
                    <label className={cx(styles.secondaryBtn, styles.ytUploadBtn)}>
                      {uploading ? <Spinner size={14} /> : <Upload size={14} aria-hidden="true" />}
                      {uploading ? "Uploading…" : "Upload thumbnail image"}
                      <input
                        type="file"
                        accept={ALLOWED_TYPES.join(",")}
                        className={styles.srOnly}
                        onChange={(event) => void uploadForItem(item.id, event)}
                        disabled={uploading}
                      />
                    </label>
                  </div>

                  <div className={styles.fieldsGrid}>
                    <div className={styles.ytUrlRow}>
                      <Field
                        label="YouTube video URL"
                        htmlFor={`yt-url-${item.id}`}
                        hint={
                          urlValid
                            ? "Paste a watch, youtu.be or Shorts link. The live site pulls the thumbnail, title and views from it automatically. Leave empty for a demo card."
                            : "Use a full youtube.com/watch, youtu.be or Shorts video link."
                        }
                      >
                        <input
                          id={`yt-url-${item.id}`}
                          className={styles.input}
                          type="url"
                          inputMode="url"
                          placeholder="https://www.youtube.com/watch?v=..."
                          value={item.videoUrl}
                          aria-invalid={!urlValid}
                          onChange={(event) => patchItem(item.id, { videoUrl: event.target.value })}
                        />
                        {rawUrl ? <span className={styles.ytLinkedUrl}>Linked video: {rawUrl}</span> : null}
                      </Field>
                      <button
                        type="button"
                        className={cx(styles.primaryBtn, styles.ytImportBtn)}
                        onClick={() => void importFromUrl(item)}
                        disabled={importing || !urlValid || rawUrl === ""}
                      >
                        {importing ? <Spinner size={15} /> : <Link2 size={15} aria-hidden="true" />}
                        {importing ? "Importing…" : "Import details"}
                      </button>
                    </div>

                    <div className={styles.fieldPair}>
                      <Field label="Video title" htmlFor={`yt-title-${item.id}`}>
                        <input
                          id={`yt-title-${item.id}`}
                          className={styles.input}
                          value={item.title}
                          maxLength={120}
                          onChange={(event) => patchItem(item.id, { title: event.target.value })}
                        />
                      </Field>
                      <Field label="Channel name" htmlFor={`yt-channel-${item.id}`}>
                        <input
                          id={`yt-channel-${item.id}`}
                          className={styles.input}
                          value={item.channel}
                          maxLength={40}
                          onChange={(event) => patchItem(item.id, { channel: event.target.value })}
                        />
                      </Field>
                    </div>

                    <div className={styles.ytMetricGrid}>
                      <Field label="Views" htmlFor={`yt-views-${item.id}`} hint="e.g. 1840000 · auto-fills on the site when a link is set">
                        <input
                          id={`yt-views-${item.id}`}
                          className={styles.input}
                          type="number"
                          min={0}
                          step={1}
                          inputMode="numeric"
                          value={item.views}
                          onChange={(event) => patchItem(item.id, { views: numberFromInput(event.target.value) })}
                        />
                      </Field>
                      <Field label="CTR (%)" htmlFor={`yt-ctr-${item.id}`} hint="From YouTube Studio">
                        <input
                          id={`yt-ctr-${item.id}`}
                          className={styles.input}
                          type="number"
                          min={0}
                          max={100}
                          step={0.1}
                          inputMode="decimal"
                          value={item.ctr}
                          onChange={(event) =>
                            patchItem(item.id, { ctr: Math.min(100, numberFromInput(event.target.value)) })
                          }
                        />
                      </Field>
                      <Field label="Likes" htmlFor={`yt-likes-${item.id}`}>
                        <input
                          id={`yt-likes-${item.id}`}
                          className={styles.input}
                          type="number"
                          min={0}
                          step={1}
                          inputMode="numeric"
                          value={item.likes}
                          onChange={(event) => patchItem(item.id, { likes: numberFromInput(event.target.value) })}
                        />
                      </Field>
                    </div>

                    <div className={styles.fieldPair}>
                      <Field label="Duration" htmlFor={`yt-duration-${item.id}`} hint="Format: 12:48">
                        <input
                          id={`yt-duration-${item.id}`}
                          className={styles.input}
                          value={item.duration}
                          maxLength={8}
                          placeholder="12:48"
                          onChange={(event) => patchItem(item.id, { duration: event.target.value })}
                        />
                      </Field>
                      <Field label="Published" htmlFor={`yt-published-${item.id}`}>
                        <input
                          id={`yt-published-${item.id}`}
                          className={styles.input}
                          value={item.published}
                          maxLength={30}
                          placeholder="3 weeks ago"
                          onChange={(event) => patchItem(item.id, { published: event.target.value })}
                        />
                      </Field>
                    </div>

                    <div className={styles.fieldPair}>
                      <Field label="Category" htmlFor={`yt-category-${item.id}`}>
                        <input
                          id={`yt-category-${item.id}`}
                          className={styles.input}
                          value={item.category}
                          maxLength={24}
                          placeholder="Finance"
                          onChange={(event) => patchItem(item.id, { category: event.target.value })}
                        />
                      </Field>
                      <Field label="Thumbnail image" htmlFor={`yt-image-${item.id}`}>
                        <select
                          id={`yt-image-${item.id}`}
                          className={styles.select}
                          value={item.image}
                          onChange={(event) => patchItem(item.id, { image: event.target.value })}
                        >
                          {imageOptions.map((url) => (
                            <option key={url} value={url}>
                              {url.startsWith("/api/media/")
                                ? `Uploaded image · ${url.split("/").pop()?.slice(0, 18)}`
                                : url.startsWith("/generated/")
                                  ? `Studio art · ${url.split("/").pop()}`
                                  : url}
                            </option>
                          ))}
                        </select>
                      </Field>
                    </div>

                    <div className={styles.switchList}>
                      <Switch
                        checked={item.visible}
                        onChange={(next) => patchItem(item.id, { visible: next })}
                        label="Show this video on the public YouTube proof shelf"
                      />
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
