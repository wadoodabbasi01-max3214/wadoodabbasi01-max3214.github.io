"use client";

import { useEffect, useRef, useState } from "react";
import type { DragEvent, ChangeEvent } from "react";
import {
  BadgeCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleAlert,
  Eye,
  EyeOff,
  FolderOpen,
  GripVertical,
  ImagePlus,
  Minimize2,
  Search,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { THUMBNAIL_FOLDER } from "@/lib/inbox";
import type { AnalyticsSnapshot, UploadResult, WorkItem } from "@/lib/types";
import { cx, makeId, titleFromFileName } from "@/lib/utils";
import ThumbVisual from "@/components/site/ThumbVisual";
import { Field, Spinner } from "./admin-ui";
import styles from "./admin.module.css";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_THUMBNAILS = 300;
const CONCURRENT_UPLOADS = 3;
const ADMIN_PAGE_SIZE = 15;

function validateFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) return "Use a JPG, PNG, WebP or AVIF image.";
  if (file.size === 0) return "That file is empty.";
  if (file.size > MAX_BYTES) return "That file is over 8 MB.";
  return null;
}

const MAX_COVER_SIDE = 1280;

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("encode"))), "image/webp", quality);
  });
}

async function optimizeImage(url: string): Promise<{ file: File; saved: number } | null> {
  const response = await fetch(url);
  if (!response.ok) throw new Error("fetch");
  const original = await response.blob();
  const bitmap = await createImageBitmap(original);
  try {
    const scale = Math.min(1, MAX_COVER_SIDE / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("canvas");
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, width, height);
    const encoded = await canvasToBlob(canvas, 0.82);
    if (encoded.size >= original.size * 0.9) return null;
    const file = new File([encoded], "cover-optimised.webp", { type: "image/webp" });
    return { file, saved: original.size - encoded.size };
  } finally {
    bitmap.close();
  }
}

function altFeedback(item: WorkItem): { good: boolean; message: string } {
  const value = item.alt.trim();
  if (value.length === 0) {
    return {
      good: false,
      message: `Empty. Screen readers hear “${item.title || "Untitled cover"} thumbnail” — describe what is in the picture instead.`,
    };
  }
  if (value.length > 125) {
    return {
      good: false,
      message: `Too long (${value.length} characters). Keep it to 125 or fewer so it is not cut off.`,
    };
  }
  if (value.trim().toLowerCase() === item.title.trim().toLowerCase()) {
    return { good: false, message: "Reads the same as the title. Add what the picture shows." };
  }
  return { good: true, message: `Good (${value.length} characters).` };
}

type CoversTabProps = {
  work: WorkItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  patchWork: (id: string, patch: Partial<WorkItem>) => void;
  setFeatured: (id: string) => void;
  moveWork: (id: string, direction: -1 | 1) => void;
  reorderWork: (dragId: string, targetId: string) => void;
  removeWork: (id: string) => void;
  addWork: (item: WorkItem) => void;
  uploadImage: (file: File) => Promise<UploadResult>;
  onNotify: (message: string, tone?: "success" | "error") => void;
  analytics?: AnalyticsSnapshot | null;
  onImportFolder?: () => Promise<void>;
};

export default function CoversTab({
  work,
  selectedId,
  onSelect,
  patchWork,
  setFeatured,
  moveWork,
  reorderWork,
  removeWork,
  addWork,
  uploadImage,
  onNotify,
  analytics = null,
  onImportFolder,
}: CoversTabProps) {
  const [folderBusy, setFolderBusy] = useState(false);
  const handleImportFolder = async () => {
    if (!onImportFolder || folderBusy) return;
    setFolderBusy(true);
    try {
      await onImportFolder();
    } finally {
      setFolderBusy(false);
    }
  };
  const [optimizing, setOptimizing] = useState<{ done: number; total: number } | null>(null);
  const dragIdRef = useRef<string | null>(null);
  const [uploading, setUploading] = useState<{ id: string; name: string }[]>([]);
  const [batch, setBatch] = useState<{ done: number; total: number; ok: number; failed: number } | null>(null);
  const [fileErrors, setFileErrors] = useState<{ name: string; message: string }[]>([]);
  const [dropActive, setDropActive] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const selected = work.find((item) => item.id === selectedId) ?? null;
  const categories = Array.from(new Set(work.map((item) => item.category))).filter(Boolean);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "visible" | "featured" | "hidden">("all");
  const [page, setPage] = useState(1);
  const normalizedQuery = query.trim().toLowerCase();
  const filteredWork = work.filter((item) => {
    if (statusFilter === "visible" && !item.visible) return false;
    if (statusFilter === "hidden" && item.visible) return false;
    if (statusFilter === "featured" && !item.featured) return false;
    if (!normalizedQuery) return true;
    return `${item.title} ${item.category} ${item.headline}`.toLowerCase().includes(normalizedQuery);
  });
  const totalPages = Math.max(1, Math.ceil(filteredWork.length / ADMIN_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * ADMIN_PAGE_SIZE;
  const pageItems = filteredWork.slice(pageStart, pageStart + ADMIN_PAGE_SIZE);
  const filteredRef = useRef(filteredWork);
  filteredRef.current = filteredWork;
  const hiddenCount = work.filter((item) => !item.visible).length;
  const featuredCount = work.filter((item) => item.featured).length;

  useEffect(() => {
    setConfirmRemove(false);
    setReplacing(false);
  }, [selectedId]);

  useEffect(() => {
    setPage(1);
  }, [query, statusFilter]);

  useEffect(() => {
    if (!selectedId) return;
    const index = filteredRef.current.findIndex((item) => item.id === selectedId);
    if (index >= 0) setPage(Math.floor(index / ADMIN_PAGE_SIZE) + 1);
  }, [selectedId]);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    if (batch || optimizing) return;

    const room = MAX_THUMBNAILS - work.length;
    if (room <= 0) {
      onNotify(`The gallery is full at ${MAX_THUMBNAILS} thumbnails. Remove some to add more.`, "error");
      return;
    }

    const errors: { name: string; message: string }[] = [];
    const incoming = Array.from(fileList);
    const overflow = incoming.length - room;
    const files = incoming.slice(0, room);
    if (overflow > 0) {
      errors.push({
        name: `${overflow} more file${overflow === 1 ? "" : "s"}`,
        message: `skipped — the gallery is full at ${MAX_THUMBNAILS} thumbnails.`,
      });
    }

    setBatch({ done: 0, total: files.length, ok: 0, failed: 0 });
    let added = 0;
    let failed = 0;
    let firstId: string | null = null;
    let lastId: string | null = null;

    const queue = files.slice();
    const worker = async () => {
      for (;;) {
        const file = queue.shift();
        if (!file) return;
        const problem = validateFile(file);
        if (problem) {
          errors.push({ name: file.name, message: problem });
          failed += 1;
        } else {
          const ticket = makeId("up");
          setUploading((prev) => [...prev, { id: ticket, name: file.name }]);
          const result = await uploadImage(file);
          setUploading((prev) => prev.filter((entry) => entry.id !== ticket));
          if ("error" in result) {
            errors.push({ name: file.name, message: result.error });
            failed += 1;
          } else {
            const item: WorkItem = {
              id: makeId("w"),
              title: titleFromFileName(file.name),
              category: "Uncategorised",
              image: result.url,
              headline: "",
              result: "",
              views: "",
              description: "",
              alt: "",
              featured: false,
              visible: true,
            };
            addWork(item);
            if (!firstId) firstId = item.id;
            lastId = item.id;
            added += 1;
          }
        }
        setBatch((prev) => (prev ? { ...prev, done: prev.done + 1, ok: added, failed } : prev));
      }
    };
    await Promise.all(
      Array.from({ length: Math.min(CONCURRENT_UPLOADS, files.length) }, () => worker()),
    );

    setBatch(null);
    setFileErrors(errors);
    if (added > 0) {
      if (work.length === 0 && firstId) setFeatured(firstId);
      if (lastId) onSelect(lastId);
      onNotify(
        added === 1
          ? "Thumbnail uploaded. Fill in its details, then publish."
          : `${added} thumbnails uploaded. Fill in their details, then publish.`,
      );
    }
    if (errors.length > 0) {
      onNotify(
        errors.length === 1
          ? `${errors[0].name}: ${errors[0].message}`
          : `${errors.length} files were skipped. Check the list under the uploader.`,
        "error",
      );
    }
  };

  const replaceImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !selected) return;
    const problem = validateFile(file);
    if (problem) {
      onNotify(problem, "error");
      return;
    }
    setReplacing(true);
    const result = await uploadImage(file);
    setReplacing(false);
    if ("error" in result) {
      onNotify(result.error, "error");
      return;
    }
    patchWork(selected.id, { image: result.url });
    onNotify("Cover artwork replaced. Publish to make it live.");
  };

  const optimizeAll = async () => {
    if (optimizing || work.length === 0) return;
    const targets = work.slice();
    setOptimizing({ done: 0, total: targets.length });
    let changed = 0;
    let saved = 0;
    let skipped = 0;
    let failed = 0;
    for (let index = 0; index < targets.length; index += 1) {
      const item = targets[index];
      try {
        const result = await optimizeImage(item.image);
        if (!result) {
          skipped += 1;
        } else {
          const upload = await uploadImage(result.file);
          if ("error" in upload) {
            failed += 1;
          } else {
            patchWork(item.id, { image: upload.url });
            changed += 1;
            saved += result.saved;
          }
        }
      } catch {
        failed += 1;
      }
      setOptimizing({ done: index + 1, total: targets.length });
    }
    setOptimizing(null);
    const parts = [`Shrunk ${changed} of ${targets.length} ${targets.length === 1 ? "thumbnail" : "thumbnails"}`];
    if (saved > 0) parts.push(`saved ${formatBytes(saved)}`);
    if (skipped > 0) parts.push(`${skipped} already lean`);
    if (failed > 0) parts.push(`${failed} could not be read`);
    const detail = parts.join(" · ");
    if (changed > 0) onNotify(`${detail}. Publish to make the lighter thumbnails live.`);
    else if (failed > 0) onNotify(`${detail}.`, "error");
    else onNotify(`${detail}. Nothing needed shrinking.`);
  };

  return (
    <div>
      <label
        className={cx(styles.dropzone, dropActive && styles.dropzoneActive, batch && styles.dropzoneBusy)}
        onDragOver={(event: DragEvent<HTMLLabelElement>) => {
          event.preventDefault();
          setDropActive(true);
        }}
        onDragLeave={() => setDropActive(false)}
        onDrop={(event: DragEvent<HTMLLabelElement>) => {
          event.preventDefault();
          setDropActive(false);
          void handleFiles(event.dataTransfer.files);
        }}
      >
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          multiple
          className="sr-only"
          onChange={(event) => {
            void handleFiles(event.target.files);
            event.target.value = "";
          }}
        />
        <span className={styles.dropzoneIcon} aria-hidden="true">
          <Upload size={22} />
        </span>
        <span className={styles.dropzoneText}>
          <strong>Drop thumbnails here or click to upload</strong>
          <span>JPG, PNG, WebP or AVIF · up to 8 MB each · batch of 100+ at once · 16:9 looks best</span>
        </span>
      </label>

      {batch ? (
        <div className={styles.uploadProgress} role="status">
          <div className={styles.uploadProgressTrack} aria-hidden="true">
            <span style={{ width: `${Math.round((batch.done / Math.max(1, batch.total)) * 100)}%` }} />
          </div>
          <p>
            Uploading {batch.done} of {batch.total}… {batch.ok} added
            {batch.failed > 0 ? ` · ${batch.failed} skipped` : ""}
          </p>
        </div>
      ) : null}

      {fileErrors.length > 0 ? (
        <ul className={styles.errorList} role="alert">
          {fileErrors.map((entry) => (
            <li key={entry.name}>
              <strong>{entry.name}</strong> {entry.message}
            </li>
          ))}
        </ul>
      ) : null}

      {work.length > 0 ? (
        <div className={styles.optimizeRow}>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => void optimizeAll()}
            disabled={optimizing !== null}
          >
            {optimizing ? <Spinner /> : <Minimize2 size={15} aria-hidden="true" />}
            {optimizing ? `Optimising ${optimizing.done} of ${optimizing.total}…` : "Optimise all thumbnails for the web"}
          </button>
          <span className={styles.optimizeHint}>
            Shrinks each thumbnail to a web-friendly size and converts it to a lighter WebP. Nothing changes on the live site
            until you publish.
          </span>
        </div>
      ) : null}

      {onImportFolder ? (
        <div className={styles.inboxCard}>
          <span className={styles.inboxIcon} aria-hidden="true">
            <FolderOpen size={18} />
          </span>
          <div className={styles.inboxBody}>
            <strong className={styles.inboxTitle}>Or drop your whole folder</strong>
            <p className={styles.inboxHint}>
              Put every thumbnail into the {THUMBNAIL_FOLDER}/ folder in the project, then import them all at once. The
              file name becomes the title — tokyo-night.jpg becomes “Tokyo Night”.
            </p>
          </div>
          <button type="button" className={styles.secondaryBtn} onClick={handleImportFolder} disabled={folderBusy}>
            {folderBusy ? (
              <>
                <Spinner size={14} /> Reading folder…
              </>
            ) : (
              <>
                <FolderOpen size={15} aria-hidden="true" /> Import from thumbnails folder
              </>
            )}
          </button>
        </div>
      ) : null}

      {work.length === 0 && uploading.length === 0 ? (
        <div className={styles.emptyPane}>
          <span className={styles.emptyPaneIcon} aria-hidden="true">
            <ImagePlus size={24} />
          </span>
          <h3>No thumbnails yet</h3>
          <p>Upload your first thumbnail above. It becomes the featured one until you pick another.</p>
        </div>
      ) : (
        <div className={styles.coversGrid}>
          <div className={styles.listPane}>
            <div className={styles.overviewRow} aria-label="Thumbnail totals">
              <div className={styles.overviewTile}>
                <span className={styles.overviewValue}>{work.length}</span>
                <span className={styles.overviewLabel}>Thumbnails</span>
              </div>
              <div className={styles.overviewTile}>
                <span className={styles.overviewValue}>{work.length - hiddenCount}</span>
                <span className={styles.overviewLabel}>On the site</span>
              </div>
              <div className={styles.overviewTile}>
                <span className={styles.overviewValue}>{featuredCount}</span>
                <span className={styles.overviewLabel}>Featured</span>
              </div>
              <div className={styles.overviewTile}>
                <span className={styles.overviewValue}>{hiddenCount}</span>
                <span className={styles.overviewLabel}>Hidden</span>
              </div>
            </div>
            <div className={styles.listTools}>
              <label className={styles.searchField}>
                <Search size={16} aria-hidden="true" />
                <span className={styles.srOnly}>Search thumbnails</span>
                <input
                  type="search"
                  className={styles.searchInput}
                  placeholder="Search title, category or headline"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
              <div className={styles.filterChips} role="group" aria-label="Filter thumbnails">
                {(
                  [
                    ["all", "All"],
                    ["visible", "On site"],
                    ["featured", "Featured"],
                    ["hidden", "Hidden"],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className={cx(styles.filterChip, statusFilter === value && styles.filterChipActive)}
                    aria-pressed={statusFilter === value}
                    onClick={() => setStatusFilter(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <p className={styles.listHint} aria-live="polite">
              {filteredWork.length === 0
                ? "No thumbnails match this view"
                : `Showing ${pageStart + 1}–${Math.min(pageStart + ADMIN_PAGE_SIZE, filteredWork.length)} of ${filteredWork.length}`}
              {filteredWork.length === work.length ? " · drag or use the arrows to set the order" : ""}
            </p>
            {filteredWork.length === 0 ? (
              <div className={styles.emptyPane}>
                <span className={styles.emptyPaneIcon} aria-hidden="true">
                  <Search size={24} />
                </span>
                <h3>No matches</h3>
                <p>Try another word or switch the filter back to All.</p>
              </div>
            ) : null}
            <ul className={styles.list} hidden={filteredWork.length === 0}>
              {pageItems.map((item) => {
                const index = work.indexOf(item);
                const isSelected = item.id === selectedId;
                return (
                  <li
                    key={item.id}
                    className={cx(
                      styles.listCard,
                      isSelected && styles.listCardSelected,
                      !item.visible && styles.listCardHidden,
                    )}
                    draggable
                    onDragStart={() => {
                      dragIdRef.current = item.id;
                    }}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      const dragId = dragIdRef.current;
                      dragIdRef.current = null;
                      if (dragId && dragId !== item.id) reorderWork(dragId, item.id);
                    }}
                    onDragEnd={() => {
                      dragIdRef.current = null;
                    }}
                  >
                    <span className={styles.grip} aria-hidden="true">
                      <GripVertical size={14} />
                    </span>
                    <button
                      type="button"
                      className={styles.listPreview}
                      onClick={() => onSelect(item.id)}
                      aria-label={`Edit ${item.title || "untitled cover"}`}
                      aria-current={isSelected ? "true" : undefined}
                    >
                      <ThumbVisual item={item} size="dialog" chrome={false} />
                    </button>
                    <div className={styles.listMeta}>
                      <span className={styles.listTitle}>{item.title || "Untitled cover"}</span>
                      <span className={styles.listSub}>
                        {item.category}
                        {item.result ? ` · ${item.result}` : ""}
                      </span>
                      <span className={styles.badgeRow}>
                        {item.featured ? (
                          <span className={styles.badge}>
                            <Star size={11} aria-hidden="true" fill="currentColor" />
                            Featured
                          </span>
                        ) : null}
                        {!item.visible ? (
                          <span className={cx(styles.badge, styles.badgeMuted)}>
                            <EyeOff size={11} aria-hidden="true" />
                            Hidden
                          </span>
                        ) : null}
                      </span>
                    </div>
                    <div className={styles.listActions}>
                      <button
                        type="button"
                        className={styles.iconBtn}
                        onClick={() => moveWork(item.id, -1)}
                        disabled={index === 0}
                        aria-label={`Move ${item.title || "thumbnail"} up`}
                      >
                        <ChevronUp size={15} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className={styles.iconBtn}
                        onClick={() => moveWork(item.id, 1)}
                        disabled={index === work.length - 1}
                        aria-label={`Move ${item.title || "thumbnail"} down`}
                      >
                        <ChevronDown size={15} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className={cx(styles.iconBtn, item.featured && styles.iconBtnActive)}
                        onClick={() => setFeatured(item.id)}
                        aria-pressed={item.featured}
                        aria-label={
                          item.featured
                            ? `Remove ${item.title || "cover"} from the hero`
                            : `Feature ${item.title || "cover"} on the hero`
                        }
                      >
                        <Star size={15} aria-hidden="true" fill={item.featured ? "currentColor" : "none"} />
                      </button>
                      <button
                        type="button"
                        className={cx(styles.iconBtn, !item.visible && styles.iconBtnActive)}
                        onClick={() => patchWork(item.id, { visible: !item.visible })}
                        aria-pressed={!item.visible}
                        aria-label={
                          item.visible
                            ? `Hide ${item.title || "cover"} from the site`
                            : `Show ${item.title || "cover"} on the site`
                        }
                      >
                        {item.visible ? <Eye size={15} aria-hidden="true" /> : <EyeOff size={15} aria-hidden="true" />}
                      </button>
                      <button
                        type="button"
                        className={cx(styles.iconBtn, styles.iconBtnDanger)}
                        onClick={() => removeWork(item.id)}
                        aria-label={`Remove ${item.title || "cover"} (can be undone before publishing)`}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
              {uploading.map((entry) => (
                <li key={entry.id} className={cx(styles.listCard, styles.uploadingCard)} aria-label={`Uploading ${entry.name}`}>
                  <span className={styles.grip} aria-hidden="true">
                    <GripVertical size={14} />
                  </span>
                  <span className={cx(styles.listPreview, styles.shimmer)} aria-hidden="true" />
                  <div className={styles.listMeta}>
                    <span className={styles.listTitle}>{entry.name}</span>
                    <span className={styles.listSub}>Uploading…</span>
                  </div>
                  <span className={styles.uploadSpinner} aria-hidden="true">
                    <Spinner size={18} />
                  </span>
                </li>
              ))}
            </ul>
            {filteredWork.length > ADMIN_PAGE_SIZE ? (
              <div className={styles.adminPager}>
                <div className={styles.adminPageControls}>
                  <button
                    type="button"
                    className={styles.adminPageBtn}
                    onClick={() => setPage(safePage - 1)}
                    disabled={safePage <= 1}
                    aria-label="Previous thumbnails page"
                  >
                    <ChevronLeft size={18} aria-hidden="true" />
                  </button>
                  <label className={styles.adminPageSelectWrap}>
                    <span>Page</span>
                    <select
                      className={styles.adminPageSelect}
                      value={safePage}
                      onChange={(event) => setPage(Number(event.target.value))}
                      aria-label="Choose thumbnails page"
                    >
                      {Array.from({ length: totalPages }, (_, i) => {
                        const a = i * ADMIN_PAGE_SIZE + 1;
                        const b = Math.min(filteredWork.length, (i + 1) * ADMIN_PAGE_SIZE);
                        return (
                          <option key={i} value={i + 1}>
                            Page {i + 1} · {a}–{b}
                          </option>
                        );
                      })}
                    </select>
                  </label>
                  <button
                    type="button"
                    className={styles.adminPageBtn}
                    onClick={() => setPage(safePage + 1)}
                    disabled={safePage >= totalPages}
                    aria-label="Next thumbnails page"
                  >
                    <ChevronRight size={18} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          {selected ? (
            <section className={styles.editorPane} aria-label={`Editing ${selected.title || "untitled cover"}`}>
              <div className={styles.editorPreview}>
                <ThumbVisual item={selected} size="hero" eager chrome={false} />
              </div>

              <div className={styles.fieldsGrid}>
                <Field label="Title" htmlFor={`cover-title-${selected.id}`}>
                  <input
                    id={`cover-title-${selected.id}`}
                    className={styles.input}
                    value={selected.title}
                    maxLength={64}
                    onChange={(event) => patchWork(selected.id, { title: event.target.value })}
                  />
                </Field>
                <Field label="Category" htmlFor={`cover-category-${selected.id}`} hint="Groups the filter chips on the site.">
                  <input
                    id={`cover-category-${selected.id}`}
                    className={styles.input}
                    value={selected.category}
                    maxLength={24}
                    list="category-options"
                    onChange={(event) => patchWork(selected.id, { category: event.target.value })}
                  />
                  <datalist id="category-options">
                    {categories.map((category) => (
                      <option key={category} value={category} />
                    ))}
                  </datalist>
                </Field>
                <Field
                  label="Overlay headline"
                  htmlFor={`cover-headline-${selected.id}`}
                  hint="Big text on the thumbnail itself. Leave empty to keep the artwork clean."
                >
                  <input
                    id={`cover-headline-${selected.id}`}
                    className={styles.input}
                    value={selected.headline}
                    maxLength={34}
                    onChange={(event) => patchWork(selected.id, { headline: event.target.value })}
                  />
                </Field>
                <div className={styles.fieldPair}>
                  <Field label="Result" htmlFor={`cover-result-${selected.id}`} hint="Optional, e.g. +18% CTR">
                    <input
                      id={`cover-result-${selected.id}`}
                      className={styles.input}
                      value={selected.result}
                      maxLength={18}
                      onChange={(event) => patchWork(selected.id, { result: event.target.value })}
                    />
                  </Field>
                  <Field label="Views" htmlFor={`cover-views-${selected.id}`} hint="Optional, e.g. 48K views">
                    <input
                      id={`cover-views-${selected.id}`}
                      className={styles.input}
                      value={selected.views}
                      maxLength={18}
                      onChange={(event) => patchWork(selected.id, { views: event.target.value })}
                    />
                  </Field>
                </div>
                <Field
                  label="Design note"
                  htmlFor={`cover-desc-${selected.id}`}
                  hint="Optional private note about the idea behind this thumbnail."
                >
                  <textarea
                    id={`cover-desc-${selected.id}`}
                    className={styles.textarea}
                    rows={3}
                    maxLength={260}
                    value={selected.description}
                    onChange={(event) => patchWork(selected.id, { description: event.target.value })}
                  />
                </Field>

                <Field
                  label="Alt text"
                  htmlFor={`cover-alt-${selected.id}`}
                  hint="Describes the picture for screen readers and search engines."
                >
                  <input
                    id={`cover-alt-${selected.id}`}
                    className={styles.input}
                    value={selected.alt}
                    maxLength={160}
                    placeholder={`${selected.title || "Cover"} thumbnail`}
                    onChange={(event) => patchWork(selected.id, { alt: event.target.value })}
                  />
                  {(() => {
                    const feedback = altFeedback(selected);
                    return (
                      <p
                        className={cx(styles.altCheck, feedback.good ? styles.altCheckGood : styles.altCheckWarn)}
                        role="status"
                      >
                        {feedback.good ? (
                          <BadgeCheck size={14} aria-hidden="true" />
                        ) : (
                          <CircleAlert size={14} aria-hidden="true" />
                        )}
                        {feedback.message}
                      </p>
                    );
                  })()}
                </Field>

                {analytics ? (
                  <p className={styles.editorNote}>
                    On the live site: opened {analytics.opens[selected.id] ?? 0}{" "}
                    {(analytics.opens[selected.id] ?? 0) === 1 ? "time" : "times"} · {analytics.views}{" "}
                    {analytics.views === 1 ? "page view" : "page views"} in total. Counts are anonymous: no cookies,
                    no IP addresses.
                  </p>
                ) : null}

                <div className={styles.toggleRow}>
                  <button
                    type="button"
                    className={cx(styles.pillToggle, selected.featured && styles.pillToggleOn)}
                    aria-pressed={selected.featured}
                    onClick={() => setFeatured(selected.id)}
                  >
                    <Star size={14} aria-hidden="true" fill={selected.featured ? "currentColor" : "none"} />
                    {selected.featured ? "Featured on the hero" : "Feature on the hero"}
                  </button>
                  <button
                    type="button"
                    className={cx(styles.pillToggle, selected.visible && styles.pillToggleOn)}
                    aria-pressed={selected.visible}
                    onClick={() => patchWork(selected.id, { visible: !selected.visible })}
                  >
                    {selected.visible ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />}
                    {selected.visible ? "Visible on the site" : "Hidden from the site"}
                  </button>
                </div>

                <div className={styles.editorActions}>
                  <label className={styles.secondaryBtn}>
                    <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(event) => void replaceImage(event)} />
                    {replacing ? <Spinner /> : <ImagePlus size={15} aria-hidden="true" />}
                    {replacing ? "Uploading…" : "Replace artwork"}
                  </label>
                  {confirmRemove ? (
                    <span className={styles.confirmRow}>
                      Remove this cover?
                      <button
                        type="button"
                        className={cx(styles.secondaryBtn, styles.dangerBtn)}
                        onClick={() => {
                          removeWork(selected.id);
                          setConfirmRemove(false);
                        }}
                      >
                        Yes, remove
                      </button>
                      <button type="button" className={styles.secondaryBtn} onClick={() => setConfirmRemove(false)}>
                        Keep it
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      className={cx(styles.secondaryBtn, styles.dangerGhost)}
                      onClick={() => setConfirmRemove(true)}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                      Remove thumbnail
                    </button>
                  )}
                </div>
                <p className={styles.editorNote}>
                  Changes stay in this browser until you press Publish.
                </p>
              </div>
            </section>
          ) : (
            <div className={cx(styles.editorPane, styles.editorEmpty)}>
              <p>Select a thumbnail on the left to edit its title, labels and design note.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
