"use client";

import { useState } from "react";
import type { ChangeEvent } from "react";
import { ImagePlus, Layers, Plus, Trash2, Upload } from "lucide-react";
import type { Comparison, UploadResult, WorkItem } from "@/lib/types";
import { cx } from "@/lib/utils";
import { Field, SectionHead, Spinner, Switch } from "./admin-ui";
import styles from "./admin.module.css";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_BYTES = 8 * 1024 * 1024;

type ImageSlot = "beforeImage" | "afterImage";

type RevealsTabProps = {
  comparisons: Comparison[];
  work: WorkItem[];
  patchComparison: (id: string, patch: Partial<Comparison>) => void;
  removeComparison: (id: string) => void;
  addComparison: () => void;
  uploadImage: (file: File) => Promise<UploadResult>;
  onNotify: (message: string, tone?: "success" | "error") => void;
};

export default function RevealsTab({
  comparisons,
  work,
  patchComparison,
  removeComparison,
  addComparison,
  uploadImage,
  onNotify,
}: RevealsTabProps) {
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const workImages = Array.from(new Set(work.map((item) => item.image)));
  const canAdd = comparisons.length < 2 && work.length >= 2;

  const uploadForSlot = async (
    comparisonId: string,
    slot: ImageSlot,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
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
    const key = `${comparisonId}-${slot}`;
    setUploadingSlot(key);
    const result = await uploadImage(file);
    setUploadingSlot(null);
    if ("error" in result) {
      onNotify(result.error, "error");
      return;
    }
    patchComparison(comparisonId, { [slot]: result.url });
    onNotify(slot === "beforeImage" ? "Before image replaced." : "After image replaced.");
  };

  return (
    <div>
      <SectionHead
        index="03"
        title="Before / after reveals"
        description="Two draggable comparisons sit on the landing page. Pick artwork from your covers or upload a separate before shot."
      />

      {comparisons.length === 0 ? (
        <div className={styles.emptyPane}>
          <span className={styles.emptyPaneIcon} aria-hidden="true">
            <Layers size={24} />
          </span>
          <h3>No reveals on stage</h3>
          <p>Add a before/after pair to turn a flat cover into a glow-up moment.</p>
          <button type="button" className={styles.primaryBtn} onClick={addComparison} disabled={!canAdd}>
            <Plus size={16} aria-hidden="true" />
            Add reveal
          </button>
          {work.length < 2 ? <p className={styles.fieldHint}>Upload at least two covers first.</p> : null}
        </div>
      ) : (
        <div className={styles.revealGrid}>
          {comparisons.map((comparison, index) => {
            const beforeUploading = uploadingSlot === `${comparison.id}-beforeImage`;
            const afterUploading = uploadingSlot === `${comparison.id}-afterImage`;
            const beforeOptions = workImages.includes(comparison.beforeImage)
              ? workImages
              : [comparison.beforeImage, ...workImages];
            const afterOptions = workImages.includes(comparison.afterImage)
              ? workImages
              : [comparison.afterImage, ...workImages];
            return (
              <article className={styles.revealCard} key={comparison.id} aria-label={`Reveal ${index + 1}: ${comparison.title}`}>
                <header className={styles.revealCardHead}>
                  <div>
                    <p className={styles.sectionIndex}>Reveal {String(index + 1).padStart(2, "0")}</p>
                    <h3 className={styles.revealCardTitle}>{comparison.title || "Untitled reveal"}</h3>
                  </div>
                  <button
                    type="button"
                    className={cx(styles.secondaryBtn, styles.dangerGhost)}
                    onClick={() => setConfirmRemoveId(confirmRemoveId === comparison.id ? null : comparison.id)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    Remove
                  </button>
                </header>

                {confirmRemoveId === comparison.id ? (
                  <div className={styles.confirmRow} role="alert">
                    Remove this reveal from the landing page?
                    <button
                      type="button"
                      className={cx(styles.secondaryBtn, styles.dangerBtn)}
                      onClick={() => {
                        removeComparison(comparison.id);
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

                <div className={styles.fieldsGrid}>
                  <Field label="Reveal title" htmlFor={`reveal-title-${comparison.id}`}>
                    <input
                      id={`reveal-title-${comparison.id}`}
                      className={styles.input}
                      value={comparison.title}
                      maxLength={64}
                      onChange={(event) => patchComparison(comparison.id, { title: event.target.value })}
                    />
                  </Field>
                  <Field label="Result badge" htmlFor={`reveal-result-${comparison.id}`} hint="Shown in the corner of the after image.">
                    <input
                      id={`reveal-result-${comparison.id}`}
                      className={styles.input}
                      value={comparison.result}
                      maxLength={18}
                      placeholder="+74% CTR"
                      onChange={(event) => patchComparison(comparison.id, { result: event.target.value })}
                    />
                  </Field>

                  {(["beforeImage", "afterImage"] as ImageSlot[]).map((slot) => {
                    const isBefore = slot === "beforeImage";
                    const value = comparison[slot];
                    const options = isBefore ? beforeOptions : afterOptions;
                    const busy = isBefore ? beforeUploading : afterUploading;
                    return (
                      <div className={styles.imageRow} key={slot}>
                        <span className={styles.imagePreview}>
                          <img
                            src={value}
                            alt=""
                            width={1280}
                            height={720}
                            className={isBefore && comparison.beforeFlat ? styles.imageFlat : undefined}
                          />
                        </span>
                        <div className={styles.imageControls}>
                          <label className={styles.label} htmlFor={`${slot}-${comparison.id}`}>
                            {isBefore ? "Before image" : "After image"}
                          </label>
                          <select
                            id={`${slot}-${comparison.id}`}
                            className={styles.select}
                            value={value}
                            onChange={(event) => patchComparison(comparison.id, { [slot]: event.target.value })}
                          >
                            {options.map((url) => {
                              const match = work.find((item) => item.image === url);
                              return (
                                <option key={url} value={url}>
                                  {match ? match.title : "Current upload"}
                                </option>
                              );
                            })}
                          </select>
                          <label className={cx(styles.secondaryBtn, styles.uploadSmall)}>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/avif"
                              className="sr-only"
                              onChange={(event) => void uploadForSlot(comparison.id, slot, event)}
                              disabled={busy}
                            />
                            {busy ? <Spinner /> : <Upload size={14} aria-hidden="true" />}
                            {busy ? "Uploading…" : "Upload new"}
                          </label>
                        </div>
                      </div>
                    );
                  })}

                  <div className={styles.fieldPair}>
                    <Field label="Before label" htmlFor={`reveal-before-label-${comparison.id}`}>
                      <input
                        id={`reveal-before-label-${comparison.id}`}
                        className={styles.input}
                        value={comparison.beforeLabel}
                        maxLength={16}
                        onChange={(event) => patchComparison(comparison.id, { beforeLabel: event.target.value })}
                      />
                    </Field>
                    <Field label="After label" htmlFor={`reveal-after-label-${comparison.id}`}>
                      <input
                        id={`reveal-after-label-${comparison.id}`}
                        className={styles.input}
                        value={comparison.afterLabel}
                        maxLength={16}
                        onChange={(event) => patchComparison(comparison.id, { afterLabel: event.target.value })}
                      />
                    </Field>
                  </div>

                  <Field label="Before headline" htmlFor={`reveal-before-headline-${comparison.id}`} hint="Small, plain text on the before side.">
                    <input
                      id={`reveal-before-headline-${comparison.id}`}
                      className={styles.input}
                      value={comparison.beforeHeadline}
                      maxLength={36}
                      onChange={(event) => patchComparison(comparison.id, { beforeHeadline: event.target.value })}
                    />
                  </Field>
                  <Field label="After headline" htmlFor={`reveal-after-headline-${comparison.id}`} hint="The big display line on the after side.">
                    <input
                      id={`reveal-after-headline-${comparison.id}`}
                      className={styles.input}
                      value={comparison.afterHeadline}
                      maxLength={34}
                      onChange={(event) => patchComparison(comparison.id, { afterHeadline: event.target.value })}
                    />
                  </Field>

                  <Field label="Reveal note" htmlFor={`reveal-note-${comparison.id}`}>
                    <textarea
                      id={`reveal-note-${comparison.id}`}
                      className={styles.textarea}
                      rows={3}
                      maxLength={220}
                      value={comparison.note}
                      onChange={(event) => patchComparison(comparison.id, { note: event.target.value })}
                    />
                  </Field>
                </div>

                <div className={styles.switchList}>
                  <Switch
                    checked={comparison.beforeFlat}
                    onChange={(next) => patchComparison(comparison.id, { beforeFlat: next })}
                    label="Flat, grey look on the before image"
                  />
                  <Switch
                    checked={comparison.visible}
                    onChange={(next) => patchComparison(comparison.id, { visible: next })}
                    label="Visible on the landing page"
                  />
                </div>
                <p className={styles.fieldHint}>
                  {comparison.beforeImage === comparison.afterImage
                    ? "Both sides use the same artwork. The flat look plus headline swap creates the before/after contrast."
                    : "Before and after use different artwork. Turn the flat look off if your before image is already finished."}
                </p>
              </article>
            );
          })}
        </div>
      )}

      {comparisons.length > 0 ? (
        <div className={styles.addRow}>
          <button type="button" className={styles.secondaryBtn} onClick={addComparison} disabled={!canAdd}>
            <Plus size={15} aria-hidden="true" />
            Add another reveal
          </button>
          <span className={styles.fieldHint}>
            {comparisons.length >= 2
              ? "Two reveals is the limit so the section stays focused."
              : work.length < 2
                ? "Upload at least two covers to add a reveal."
                : "You can add one more reveal."}
          </span>
        </div>
      ) : null}

      {work.length === 0 && comparisons.length > 0 ? (
        <p className={styles.inlineNotice}>
          <ImagePlus size={15} aria-hidden="true" />
          Your covers list is empty. Existing reveal images still work, but add covers to pick new ones.
        </p>
      ) : null}
    </div>
  );
}
