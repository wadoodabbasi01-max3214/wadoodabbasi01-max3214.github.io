"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Download,
  Eye,
  Globe2,
  RotateCcw,
  Rocket,
  ShieldCheck,
} from "lucide-react";
import type { AnalyticsSnapshot, SiteContent, StorageMode } from "@/lib/types";
import { getTheme } from "@/lib/theme";
import { cx, formatSavedTime } from "@/lib/utils";
import { SectionHead, Spinner } from "./admin-ui";
import styles from "./admin.module.css";

type PublishTabProps = {
  draft: SiteContent;
  saved: SiteContent | null;
  dirty: boolean;
  saving: boolean;
  defaultPasscode: boolean;
  storage: StorageMode;
  analytics: AnalyticsSnapshot | null;
  onSave: () => void;
  onExport: () => void;
  onRestoreDemo: () => void;
  onResetAnalytics: () => void;
};

export default function PublishTab({
  draft,
  saved,
  dirty,
  saving,
  defaultPasscode,
  storage,
  analytics,
  onSave,
  onExport,
  onRestoreDemo,
  onResetAnalytics,
}: PublishTabProps) {
  const [confirmRestore, setConfirmRestore] = useState(false);
  const theme = getTheme(draft.settings.theme);
  const visibleThumbnails = draft.work.filter((item) => item.visible).length;
  const visibleReveals = draft.comparisons.filter((item) => item.visible).length;
  const visibleYoutube = draft.youtube.filter((item) => item.visible).length;

  return (
    <div>
      <SectionHead
        index="05"
        title="Publish and hosting"
        description="Save your studio changes to the site, download a backup, or read what it takes to put Thumbforge online for free."
      />

      <div className={styles.summaryGrid}>
        <div className={styles.summaryCard}>
          <span>Thumbnails live</span>
          <strong>{visibleThumbnails}</strong>
          <small>
            {draft.work.length} total · {draft.work.length - visibleThumbnails} hidden
          </small>
        </div>
        <div className={styles.summaryCard}>
          <span>Reveals live</span>
          <strong>{visibleReveals}</strong>
          <small>{draft.settings.showReveals ? "Section switched on" : "Section switched off"}</small>
        </div>
        <div className={styles.summaryCard}>
          <span>Stage theme</span>
          <strong className={styles.summaryTheme}>
            <i style={{ background: theme.bg, borderColor: draft.settings.accent }} />
            {theme.name}
          </strong>
          <small>Accent {draft.settings.accent}</small>
        </div>
        <div className={styles.summaryCard}>
          <span>Last published</span>
          <strong className={styles.summaryTime}>{formatSavedTime(saved?.updatedAt ?? "")}</strong>
          <small>{dirty ? "You have newer changes waiting." : "The site matches this studio."}</small>
        </div>
      </div>

      <div className={styles.publishGrid}>
        <section className={styles.panelCard} aria-labelledby="publish-live">
          <div className={styles.panelHead}>
            <span className={styles.panelIcon} aria-hidden="true">
              <Rocket size={17} />
            </span>
            <div>
              <h3 id="publish-live">Publish to the site</h3>
              <p>
                Publishing saves your thumbnails, reveals and style, then sends the finished site to your
                public address at wadoodabbasi01-max3214.github.io.
              </p>
            </div>
          </div>

          {dirty ? (
            <div className={styles.publishState}>
              <AlertTriangle size={17} aria-hidden="true" />
              <div>
                <strong>Unsaved changes</strong>
                <span>Your edits are safe in this tab, but visitors cannot see them yet.</span>
              </div>
            </div>
          ) : (
            <div className={cx(styles.publishState, styles.publishStateOk)}>
              <CheckCircle2 size={17} aria-hidden="true" />
              <div>
                <strong>Everything is live</strong>
                <span>Refresh the landing page to see the current version.</span>
              </div>
            </div>
          )}

          <div className={styles.publishActions}>
            <button type="button" className={styles.primaryBtn} onClick={onSave} disabled={saving}>
              {saving ? <Spinner /> : <Rocket size={16} aria-hidden="true" />}
              {saving ? "Publishing…" : "Publish changes"}
            </button>
            <a href="/" className={styles.secondaryBtn}>
              <Globe2 size={15} aria-hidden="true" />
              Open the site
            </a>
          </div>

          {defaultPasscode ? (
            <p className={styles.inlineNotice}>
              <ShieldCheck size={15} aria-hidden="true" />
              The starter passcode is still active. Set ADMIN_PASSWORD before sharing your studio link.
            </p>
          ) : null}
          <p className={styles.inlineNotice}>
            <Cloud size={15} aria-hidden="true" />
            {storage === "cloud"
              ? "Cloud storage is connected. Thumbnails and published edits are saved in Vercel Blob."
              : storage === "read-only"
                ? "This host is read-only and no cloud storage is connected, so publishing is disabled until BLOB_READ_WRITE_TOKEN is set."
                : "Storage is this machine's local disk. Connect Vercel Blob to keep uploads on a serverless host."}
          </p>

          <div className={styles.backupRow}>
            <button type="button" className={styles.secondaryBtn} onClick={onExport}>
              <Download size={15} aria-hidden="true" />
              Download backup
            </button>
            {confirmRestore ? (
              <span className={styles.confirmRow} role="alert">
                Replace the editor with the starter demo?
                <button
                  type="button"
                  className={cx(styles.secondaryBtn, styles.dangerBtn)}
                  onClick={() => {
                    onRestoreDemo();
                    setConfirmRestore(false);
                  }}
                >
                  Yes, restore demo
                </button>
                <button type="button" className={styles.secondaryBtn} onClick={() => setConfirmRestore(false)}>
                  Cancel
                </button>
              </span>
            ) : (
              <button type="button" className={cx(styles.secondaryBtn, styles.dangerGhost)} onClick={() => setConfirmRestore(true)}>
                <RotateCcw size={15} aria-hidden="true" />
                Restore starter demo
              </button>
            )}
          </div>
          <p className={styles.fieldHint}>
            The backup is a JSON file of everything in the editor. Restoring the demo only changes the
            editor until you publish.
          </p>
        </section>

        <section className={styles.panelCard} aria-labelledby="publish-hosting">
          <div className={styles.panelHead}>
            <span className={styles.panelIcon} aria-hidden="true">
              <Cloud size={17} />
            </span>
            <div>
              <h3 id="publish-hosting">Free hosting checklist</h3>
              <p>Thumbforge is a standard Next.js app. Vercel&apos;s free Hobby plan is the shortest route to a free URL.</p>
            </div>
          </div>

          <ol className={styles.checklist}>
            <li>
              <span>1</span>
              <p>
                <strong>Deploy the app.</strong> The project includes its deployment configuration, so a
                host can build it with no extra setup.
              </p>
            </li>
            <li>
              <span>2</span>
              <p>
                <strong>Lock the studio.</strong> Add <code>ADMIN_PASSWORD</code> (your passcode) and{" "}
                <code>ADMIN_SECRET</code> (a long random string) in the host&apos;s environment settings.
              </p>
            </li>
            <li>
              <span>3</span>
              <p>
                {storage === "cloud" ? (
                  <>
                    <strong>Cloud storage is connected.</strong> Thumbnails and published edits are saved in
                    Vercel Blob, so they survive restarts and redeploys.
                  </>
                ) : (
                  <>
                    <strong>Add durable storage for uploads.</strong> Create a free Vercel Blob store and
                    connect it to the project. Its <code>BLOB_READ_WRITE_TOKEN</code> variable switches
                    Thumbforge to cloud storage automatically; until then, uploads on a public serverless
                    URL reset when the app restarts.
                  </>
                )}
              </p>
            </li>
            <li>
              <span>4</span>
              <p>
                <strong>Or keep it on disk.</strong> An always-on Node host keeps <code>data/</code> on
                its disk, so thumbnails and edits survive restarts with no extra service.
              </p>
            </li>
          </ol>
        </section>
      </div>

      <section className={cx(styles.panelCard, styles.spacedCard)} aria-labelledby="publish-insights">
        <div className={styles.panelHead}>
          <span className={styles.panelIcon} aria-hidden="true">
            <Eye size={17} />
          </span>
          <div>
            <h3 id="publish-insights">Visitors and reach</h3>
            <p>Anonymous page views from the live site — no cookies and no IP addresses are stored.</p>
          </div>
        </div>
        <div className={styles.insightsGrid}>
          <div className={styles.summaryCard}>
            <span>Page views</span>
            <strong>{analytics ? analytics.views : "—"}</strong>
            <small>{draft.settings.analytics ? "Counting is on" : "Counting is switched off in Style"}</small>
          </div>
          <div className={styles.summaryCard}>
            <span>YouTube proof live</span>
            <strong>{visibleYoutube}</strong>
            <small>{draft.youtube.length} tracked · {draft.youtube.length - visibleYoutube} hidden</small>
          </div>
        </div>
        <div className={styles.insightsActions}>
          <p className={styles.insightsNote}>
            Page views are counted anonymously when the counter is switched on in Style.
          </p>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => {
              if (window.confirm("Reset all page views to zero?")) onResetAnalytics();
            }}
            disabled={!analytics || analytics.views === 0}
          >
            Reset counters
          </button>
        </div>
      </section>

      <BriefsPanel />
    </div>
  );
}

type BriefRow = {
  id: string;
  createdAt: string;
  email: string;
  title: string;
  pictures: string[];
  inspiration: string;
};

function BriefsPanel() {
  const [briefs, setBriefs] = useState<BriefRow[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const response = await fetch("/api/admin/briefs", { cache: "no-store" });
      const data = (await response.json().catch(() => ({}))) as { briefs?: BriefRow[]; error?: string };
      if (!response.ok) throw new Error(data.error || "Could not load briefs.");
      setBriefs(data.briefs ?? []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load briefs.");
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const clearAll = async () => {
    if (!window.confirm("Delete every saved brief?")) return;
    setBusy(true);
    try {
      const response = await fetch("/api/admin/briefs", { method: "DELETE" });
      if (response.ok) setBriefs([]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={cx(styles.panelCard, styles.spacedCard)} aria-labelledby="publish-briefs">
      <div className={styles.panelHead}>
        <span className={styles.panelIcon} aria-hidden="true">
          <Download size={17} />
        </span>
        <div>
          <h3 id="publish-briefs">Briefs from the site</h3>
          <p>Thumbnail requests sent through the form at the bottom of the landing page.</p>
        </div>
      </div>
      {error ? <p className={styles.insightsNote}>{error}</p> : null}
      {briefs === null && !error ? <p className={styles.insightsNote}>Loading briefs…</p> : null}
      {briefs && briefs.length === 0 ? <p className={styles.insightsNote}>No briefs yet.</p> : null}
      {briefs && briefs.length > 0 ? (
        <div className={styles.insightsGrid}>
          {briefs.map((brief) => (
            <div key={brief.id} className={styles.summaryCard}>
              <span>
                {formatSavedTime(brief.createdAt)} · {brief.email}
              </span>
              <strong>{brief.title}</strong>
              <small>{brief.inspiration || "No inspiration notes."}</small>
              <small>{brief.pictures.length ? `Pictures: ${brief.pictures.join(", ")}` : "No pictures listed."}</small>
            </div>
          ))}
        </div>
      ) : null}
      <div className={styles.insightsActions}>
        <button type="button" className={styles.secondaryBtn} onClick={() => void load()}>
          Refresh
        </button>
        <button
          type="button"
          className={styles.secondaryBtn}
          onClick={() => void clearAll()}
          disabled={busy || !briefs || briefs.length === 0}
        >
          Clear briefs
        </button>
      </div>
    </section>
  );
}
