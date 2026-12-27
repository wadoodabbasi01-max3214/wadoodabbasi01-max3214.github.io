"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Images,
  Layers,
  LogOut,
  Palette,
  Rocket,
  PlaySquare,
  X,
} from "lucide-react";
import type {
  AnalyticsSnapshot,
  Comparison,
  Settings,
  SiteContent,
  StatItem,
  StorageMode,
  UploadResult,
  WorkItem,
  YoutubeItem,
} from "@/lib/types";
import { createSeedContent } from "@/lib/seed-content";
import { cx, formatSavedTime, makeId } from "@/lib/utils";
import { parseYoutubeLines, youtubeVideoId } from "@/lib/youtube";
import BrandMark from "@/components/BrandMark";
import CoversTab from "./CoversTab";
import LoginView from "./LoginView";
import PublishTab from "./PublishTab";
import RevealsTab from "./RevealsTab";
import StyleTab from "./StyleTab";
import YoutubeTab from "./YoutubeTab";
import { Spinner } from "./admin-ui";
import styles from "./admin.module.css";

type View = "loading" | "login" | "studio" | "error";
type TabId = "covers" | "youtube" | "reveals" | "style" | "publish";
type Tone = "success" | "error";
type ToastAction = { label: string; onClick: () => void };
type Toast = { id: number; message: string; tone: Tone; action?: ToastAction };

const TABS: { id: TabId; label: string; icon: typeof Images }[] = [
  { id: "covers", label: "Thumbnails", icon: Images },
  { id: "youtube", label: "YouTube proof", icon: PlaySquare },
  { id: "reveals", label: "Reveals", icon: Layers },
  { id: "style", label: "Style", icon: Palette },
  { id: "publish", label: "Publish", icon: Rocket },
];

export default function AdminApp() {
  const [view, setView] = useState<View>("loading");
  const [loadError, setLoadError] = useState("");
  const [defaultPasscode, setDefaultPasscode] = useState(false);
  const [locked, setLocked] = useState(false);
  const [storage, setStorage] = useState<StorageMode>("disk");
  const [analytics, setAnalytics] = useState<AnalyticsSnapshot | null>(null);
  const [saved, setSaved] = useState<SiteContent | null>(null);
  const [draft, setDraft] = useState<SiteContent | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("covers");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const removedRef = useRef<{ item: WorkItem; index: number } | null>(null);

  const notify = useCallback((message: string, tone: Tone = "success", action?: ToastAction) => {
    setToast({ id: Date.now(), message, tone, action });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), toast.action ? 7000 : 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const loadAnalytics = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/analytics", { cache: "no-store" });
      if (!response.ok) return;
      const data = (await response.json()) as AnalyticsSnapshot;
      setAnalytics({ views: data.views, opens: data.opens });
    } catch {
      // Counters are optional; the studio still works without them.
    }
  }, []);

  const resetAnalytics = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/analytics", { method: "DELETE" });
      if (!response.ok) throw new Error("reset");
      const data = (await response.json()) as AnalyticsSnapshot;
      setAnalytics({ views: data.views, opens: data.opens });
      notify("Visit counters reset to zero.");
    } catch {
      notify("Counters could not be reset. Try again.", "error");
    }
  }, [notify]);

  const loadContent = useCallback(async () => {
    const response = await fetch("/api/admin/content", { cache: "no-store" });
    if (response.status === 401) {
      setView("login");
      return;
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || "The studio content could not be loaded.");
    }
    const content = data as SiteContent;
    setSaved(content);
    setDraft(content);
    setSelectedId(content.work[0]?.id ?? null);
    setView("studio");
    void loadAnalytics();
  }, [loadAnalytics]);

  const bootstrap = useCallback(async () => {
    setView("loading");
    setLoadError("");
    try {
      const response = await fetch("/api/admin/session", { cache: "no-store" });
      if (!response.ok) throw new Error("The studio server did not answer.");
      const data = await response.json();
      setDefaultPasscode(Boolean(data.defaultPasscode));
      setLocked(Boolean(data.locked));
      if (data.storage === "cloud" || data.storage === "read-only" || data.storage === "disk") {
        setStorage(data.storage);
      }
      if (!data.authenticated) {
        setView("login");
        return;
      }
      await loadContent();
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "The studio could not be reached.");
      setView("error");
    }
  }, [loadContent]);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  const dirty = useMemo(() => {
    if (!saved || !draft) return false;
    return JSON.stringify(saved) !== JSON.stringify(draft);
  }, [saved, draft]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const handleLogin = async (password: string): Promise<string | null> => {
    try {
      const response = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return typeof data.error === "string" ? data.error : "Sign-in failed. Try again.";
      }
      setDefaultPasscode(Boolean(data.defaultPasscode));
      setLocked(Boolean(data.locked));
      if (data.storage === "cloud" || data.storage === "read-only" || data.storage === "disk") {
        setStorage(data.storage);
      }
      try {
        await loadContent();
      } catch (error) {
        return error instanceof Error ? error.message : "Signed in, but the content could not load.";
      }
      notify("Welcome back. Your studio is ready.");
      return null;
    } catch {
      return "Could not reach the studio. Check your connection and try again.";
    }
  };

  const logout = async () => {
    if (dirty && !window.confirm("You have unsaved changes. Sign out anyway?")) return;
    try {
      await fetch("/api/admin/session", { method: "DELETE" });
    } catch {
      // The local session is cleared below even if the network request fails.
    }
    setSaved(null);
    setDraft(null);
    setToast(null);
    setActiveTab("covers");
    setView("login");
  };

  const save = useCallback(async () => {
    if (!draft || saving) return;
    setSaving(true);
    try {
      const response = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        setView("login");
        notify("Your studio session ended. Sign in again.", "error");
        return;
      }
      if (!response.ok) {
        notify(typeof data.error === "string" ? data.error : "Could not publish changes.", "error");
        return;
      }
      const next = data as SiteContent;
      setSaved(next);
      setDraft(next);
      notify("Saved. Putting the new version on the live site…");
      try {
        const deployResponse = await fetch("/api/admin/deploy", { method: "POST" });
        const deployed = await deployResponse.json().catch(() => ({}));
        if (deployResponse.ok && deployed.url) {
          notify(`Live. Your public site is updated: ${deployed.url} (it can take about a minute to refresh).`);
        } else {
          notify(
            typeof deployed.error === "string"
              ? `Saved in the studio, but the public site did not update: ${deployed.error}`
              : "Saved in the studio, but the public site did not update. Try publishing again.",
            "error",
          );
        }
      } catch {
        notify("Saved in the studio, but the connection dropped while updating the public site. Try publishing again.", "error");
      }
    } catch {
      notify("Could not reach the studio server. Your changes are still here — try again.", "error");
    } finally {
      setSaving(false);
    }
  }, [draft, saving, notify]);

  const uploadImage = useCallback(async (file: File): Promise<UploadResult> => {
    const form = new FormData();
    form.append("file", file);
    try {
      const response = await fetch("/api/admin/upload", { method: "POST", body: form });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        setView("login");
        return { error: "Your studio session ended. Sign in again." };
      }
      if (!response.ok) {
        return { error: typeof data.error === "string" ? data.error : "Upload failed. Try again." };
      }
      return { url: data.url as string };
    } catch {
      return { error: "Upload failed. Check your connection and try again." };
    }
  }, []);

  const patchSettings = useCallback((patch: Partial<Settings>) => {
    setDraft((current) => (current ? { ...current, settings: { ...current.settings, ...patch } } : current));
  }, []);

  const patchStat = useCallback((index: number, patch: Partial<StatItem>) => {
    setDraft((current) =>
      current
        ? {
            ...current,
            settings: {
              ...current.settings,
              stats: current.settings.stats.map((stat, statIndex) =>
                statIndex === index ? { ...stat, ...patch } : stat,
              ),
            },
          }
        : current,
    );
  }, []);

  const patchWork = useCallback((id: string, patch: Partial<WorkItem>) => {
    setDraft((current) =>
      current
        ? { ...current, work: current.work.map((item) => (item.id === id ? { ...item, ...patch } : item)) }
        : current,
    );
  }, []);

  const setFeatured = useCallback((id: string) => {
    setDraft((current) =>
      current
        ? { ...current, work: current.work.map((item) => ({ ...item, featured: item.id === id })) }
        : current,
    );
  }, []);

  const addWork = useCallback((item: WorkItem) => {
    setDraft((current) => {
      if (!current) return current;
      const makeFeatured = current.work.length === 0;
      const work = [...current.work, { ...item, featured: makeFeatured }];
      return { ...current, work };
    });
  }, []);

  const moveWork = useCallback((id: string, direction: -1 | 1) => {
    setDraft((current) => {
      if (!current) return current;
      const index = current.work.findIndex((item) => item.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.work.length) return current;
      const work = [...current.work];
      [work[index], work[target]] = [work[target], work[index]];
      return { ...current, work };
    });
  }, []);

  const reorderWork = useCallback((dragId: string, targetId: string) => {
    setDraft((current) => {
      if (!current) return current;
      const from = current.work.findIndex((item) => item.id === dragId);
      const to = current.work.findIndex((item) => item.id === targetId);
      if (from < 0 || to < 0 || from === to) return current;
      const work = [...current.work];
      const [moved] = work.splice(from, 1);
      work.splice(to, 0, moved);
      return { ...current, work };
    });
  }, []);

  const undoRemove = useCallback(() => {
    const removed = removedRef.current;
    if (!removed) return;
    removedRef.current = null;
    setDraft((current) => {
      if (!current) return current;
      const work = [...current.work];
      work.splice(Math.min(removed.index, work.length), 0, removed.item);
      return { ...current, work };
    });
    setSelectedId(removed.item.id);
    notify("Thumbnail restored to the list.");
  }, [notify]);

  const removeWork = useCallback(
    (id: string) => {
      if (!draft) return;
      const index = draft.work.findIndex((item) => item.id === id);
      if (index < 0) return;
      const item = draft.work[index];
      removedRef.current = { item, index };
      const work = draft.work.filter((entry) => entry.id !== id);
      setDraft({ ...draft, work });
      if (selectedId === id) {
        setSelectedId(work[index]?.id ?? work[index - 1]?.id ?? null);
      }
      notify("Thumbnail removed from the list. Publish to make it permanent.", "success", {
        label: "Undo",
        onClick: undoRemove,
      });
    },
    [draft, selectedId, notify, undoRemove],
  );

  const patchYoutube = useCallback((id: string, patch: Partial<YoutubeItem>) => {
    setDraft((current) =>
      current
        ? {
            ...current,
            youtube: current.youtube.map((item) => (item.id === id ? { ...item, ...patch } : item)),
          }
        : current,
    );
  }, []);

  const addYoutube = useCallback(() => {
    setDraft((current) => {
      if (!current) return current;
      if (current.youtube.length >= 60) return current;
      const firstImage = current.work.find((item) => item.visible)?.image ?? current.work[0]?.image ?? "/generated/cover-finance.jpg";
      const next: YoutubeItem = {
        id: makeId("yt"),
        title: "New YouTube video",
        channel: current.settings.siteName || "Thumbforge",
        image: firstImage,
        videoUrl: "",
        views: 0,
        ctr: 0,
        likes: 0,
        duration: "10:00",
        published: "Just now",
        category: "General",
        visible: true,
      };
      return { ...current, youtube: [next, ...current.youtube] };
    });
    notify("Slot added. Paste its YouTube link and CTR below.");
  }, [notify]);

  const removeYoutube = useCallback(
    (id: string) => {
      setDraft((current) =>
        current ? { ...current, youtube: current.youtube.filter((item) => item.id !== id) } : current,
      );
      notify("Video removed. Publish to update the site.");
    },
    [notify],
  );

  const moveYoutube = useCallback((id: string, direction: -1 | 1) => {
    setDraft((current) => {
      if (!current) return current;
      const index = current.youtube.findIndex((item) => item.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.youtube.length) return current;
      const youtube = [...current.youtube];
      [youtube[index], youtube[target]] = [youtube[target], youtube[index]];
      return { ...current, youtube };
    });
  }, []);

  const importThumbnailsFolder = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/library", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "thumbnails" }),
      });
      const data = (await response.json().catch(() => null)) as { items?: WorkItem[]; error?: string } | null;
      if (!response.ok || !Array.isArray(data?.items)) {
        notify(typeof data?.error === "string" ? data.error : "The thumbnails folder could not be read.", "error");
        return;
      }
      const found = data.items;
      if (found.length === 0) {
        notify("No images in public/thumbnails yet. Drop your thumbnails into that folder first.", "error");
        return;
      }
      const have = new Set((draft?.work ?? []).map((item) => item.image));
      const fresh = found.filter((item) => !have.has(item.image));
      if (fresh.length === 0) {
        notify(`All ${found.length} thumbnails from the folder are already in your list.`);
        return;
      }
      setDraft((current) => (current ? { ...current, work: [...fresh, ...current.work] } : current));
      const skipped = found.length - fresh.length;
      notify(
        `${fresh.length} thumbnail${fresh.length === 1 ? "" : "s"} added from the folder${skipped > 0 ? ` · ${skipped} already listed` : ""}. Publish to put them on the site.`,
      );
    } catch {
      notify("Could not reach the studio server. Try again.", "error");
    }
  }, [draft, notify]);

  const importYoutubeLinks = useCallback(
    async (rawText: string, note?: string) => {
      const parsed = parseYoutubeLines(rawText);
      const tail = note ? ` ${note}` : "";
      if (parsed.links.length === 0) {
        notify(
          `${
            parsed.invalid.length > 0
              ? "No valid YouTube links found. Paste full youtube.com/watch, youtu.be or Shorts links, one per line."
              : "No links found. Paste one YouTube link per line."
          }${tail}`,
          "error",
        );
        return;
      }
      const current = draft;
      if (!current) return;
      const have = new Set(
        current.youtube.map((item) => youtubeVideoId(item.videoUrl)).filter((id): id is string => Boolean(id)),
      );
      const ids: string[] = [];
      for (const link of parsed.links) {
        const id = youtubeVideoId(link);
        if (id && !have.has(id) && !ids.includes(id)) ids.push(id);
      }
      const room = Math.max(0, 60 - current.youtube.length);
      if (room === 0) {
        notify("The shelf is full (60 slots). Remove a slot first.", "error");
        return;
      }
      if (ids.length === 0) {
        notify(`Those ${parsed.links.length} videos are already on the shelf.${tail}`);
        return;
      }
      const take = ids.slice(0, room);
      const fallbackImage =
        current.work.find((item) => item.visible)?.image ?? current.work[0]?.image ?? "/generated/cover-finance.jpg";
      const created: YoutubeItem[] = take.map((id) => ({
        id: makeId("yt"),
        title: "YouTube video",
        channel: current.settings.siteName || "Thumbforge",
        image: fallbackImage,
        videoUrl: `https://www.youtube.com/watch?v=${id}`,
        views: 0,
        ctr: 0,
        likes: 0,
        duration: "10:00",
        published: "Just now",
        category: "General",
        visible: true,
      }));
      setDraft((d) => (d ? { ...d, youtube: [...created, ...d.youtube] } : d));
      notify(`Adding ${created.length} video${created.length === 1 ? "" : "s"} from links…${tail}`);
      let filled = 0;
      for (const item of created) {
        try {
          const response = await fetch("/api/admin/youtube", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ url: item.videoUrl }),
          });
          if (!response.ok) continue;
          const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
          const patch: Partial<YoutubeItem> = {};
          if (typeof data.title === "string" && data.title.trim()) patch.title = data.title;
          if (typeof data.channel === "string" && data.channel.trim()) patch.channel = data.channel;
          if (typeof data.image === "string" && data.image.trim()) patch.image = data.image;
          if (typeof data.views === "number" && Number.isFinite(data.views)) patch.views = data.views;
          if (typeof data.likes === "number" && Number.isFinite(data.likes)) patch.likes = data.likes;
          if (typeof data.duration === "string" && /^\d{1,3}:\d{2}$/.test(data.duration)) patch.duration = data.duration;
          if (typeof data.published === "string" && data.published.trim()) patch.published = data.published;
          if (Object.keys(patch).length > 0) {
            filled += 1;
            patchYoutube(item.id, patch);
          }
        } catch {
          // keep the link; the public page fills details when YouTube is reachable
        }
      }
      const skipped = ids.length - take.length;
      notify(
        `Imported ${created.length} video${created.length === 1 ? "" : "s"}. ${
          filled > 0
            ? `${filled} filled from YouTube.`
            : "YouTube could not be reached — titles and thumbnails can be edited below."
        }${skipped > 0 ? ` ${skipped} more did not fit (60-slot limit).` : ""}${tail} Publish to go live.`,
      );
    },
    [draft, notify, patchYoutube],
  );

  const importYoutubeLinksFile = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/library", { cache: "no-store" });
      const data = (await response.json().catch(() => null)) as {
        youtube?: { links?: string[]; invalid?: string[] };
        error?: string;
      } | null;
      if (!response.ok || !data?.youtube) {
        notify(typeof data?.error === "string" ? data.error : "The links file could not be read.", "error");
        return;
      }
      const links = data.youtube.links ?? [];
      const invalid = data.youtube.invalid ?? [];
      const note =
        invalid.length > 0 ? `${invalid.length} line(s) in data/youtube-links.txt were not YouTube links and were skipped.` : "";
      if (links.length === 0) {
        notify(
          `${invalid.length > 0 ? note : "data/youtube-links.txt has no links yet. Paste your YouTube links there, save the file, then try again."}`,
          "error",
        );
        return;
      }
      await importYoutubeLinks(links.join("\n"), note);
    } catch {
      notify("Could not reach the studio server. Try again.", "error");
    }
  }, [importYoutubeLinks, notify]);

  const patchComparison = useCallback((id: string, patch: Partial<Comparison>) => {
    setDraft((current) =>
      current
        ? {
            ...current,
            comparisons: current.comparisons.map((item) => (item.id === id ? { ...item, ...patch } : item)),
          }
        : current,
    );
  }, []);

  const addComparison = useCallback(() => {
    if (!draft) return;
    if (draft.comparisons.length >= 2) {
      notify("Two reveals is the limit so the section stays focused.", "error");
      return;
    }
    if (draft.work.length < 2) {
      notify("Upload at least two thumbnails before adding a reveal.", "error");
      return;
    }
    const source = draft.work[1];
    const next: Comparison = {
      id: makeId("c"),
      title: source.title || "New reveal",
      beforeImage: source.image,
      afterImage: source.image,
      beforeLabel: "Before",
      afterLabel: "After",
      beforeHeadline: source.title,
      afterHeadline: source.headline || source.title,
      result: source.result,
      note: "",
      beforeFlat: true,
      visible: true,
    };
    setDraft({ ...draft, comparisons: [...draft.comparisons, next] });
    notify("Reveal added. Pick its images and words below.");
  }, [draft, notify]);

  const removeComparison = useCallback(
    (id: string) => {
      setDraft((current) =>
        current ? { ...current, comparisons: current.comparisons.filter((item) => item.id !== id) } : current,
      );
      notify("Reveal removed. Publish to update the site.");
    },
    [notify],
  );

  const restoreDemo = useCallback(() => {
    const seed = createSeedContent();
    setDraft((current) => ({ ...seed, updatedAt: current?.updatedAt ?? seed.updatedAt }));
    setSelectedId(seed.work[0]?.id ?? null);
    notify("Starter demo loaded into the editor. Publish to keep it.");
  }, [notify]);

  const exportBackup = useCallback(() => {
    if (!draft) return;
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `thumbfolio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    notify("Backup downloaded.");
  }, [draft, notify]);

  const handleTabKeys = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const current = TABS.findIndex((tab) => tab.id === activeTab);
    const nextIndex = (current + (event.key === "ArrowRight" ? 1 : -1) + TABS.length) % TABS.length;
    const next = TABS[nextIndex].id;
    setActiveTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  };

  const toastBar = toast ? (
    <div className={styles.toastRegion} aria-live="polite">
      <div className={cx(styles.toast, toast.tone === "error" && styles.toastError)} role={toast.tone === "error" ? "alert" : "status"}>
        <span>{toast.message}</span>
        {toast.action ? (
          <button type="button" className={styles.toastAction} onClick={toast.action.onClick}>
            {toast.action.label}
          </button>
        ) : null}
        <button type="button" className={styles.toastClose} onClick={() => setToast(null)} aria-label="Dismiss message">
          <X size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  ) : null;

  if (view === "loading") {
    return (
      <div className={styles.adminShell}>
        <div className={styles.centerPane} role="status" aria-live="polite">
          <Spinner size={26} />
          <p>Opening the studio…</p>
        </div>
      </div>
    );
  }

  if (view === "error") {
    return (
      <div className={styles.adminShell}>
        <div className={styles.centerPane} role="alert">
          <span className={styles.centerIcon} aria-hidden="true">
            <AlertTriangle size={24} />
          </span>
          <h1>We couldn&apos;t open the studio</h1>
          <p>{loadError}</p>
          <div className={styles.centerActions}>
            <button type="button" className={styles.primaryBtn} onClick={() => void bootstrap()}>
              Try again
            </button>
            <Link href="/" className={styles.secondaryBtn}>
              Back to the site
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (view === "login" || !draft) {
    return (
      <div className={styles.adminShell}>
        <LoginView defaultPasscode={defaultPasscode} locked={locked} onLogin={handleLogin} />
      </div>
    );
  }

  return (
    <div className={styles.adminShell}>
      <h1 className={styles.srOnly}>Thumbforge Studio</h1>
      <header className={styles.topBar}>
        <div className={styles.topBarInner}>
          <div className={styles.topBrand}>
            <Link href="/" className={styles.topLogo} aria-label="Thumbforge — open the site">
              <BrandMark size={32} />
              <span>Thumbforge</span>
            </Link>
            <span className={styles.studioTag}>Studio</span>
          </div>

          <nav className={styles.tabs} aria-label="Studio sections" onKeyDown={handleTabKeys}>
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`tab-${tab.id}`}
                  type="button"
                  aria-pressed={active}
                  className={cx(styles.tab, active && styles.tabActive)}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <Icon size={15} aria-hidden="true" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className={styles.topActions}>
            <span
              className={cx(styles.saveState, dirty ? styles.saveStateDirty : styles.saveStateClean)}
              aria-live="polite"
            >
              <i aria-hidden="true" />
              {dirty ? "Unsaved changes" : "All changes live"}
            </span>
            <button
              type="button"
              className={styles.saveBtn}
              onClick={() => void save()}
              disabled={saving}
            >
              {saving ? <Spinner size={15} /> : <Rocket size={15} aria-hidden="true" />}
              <span>{saving ? "Publishing…" : "Publish"}</span>
            </button>
            <Link href="/" className={styles.headerIcon} aria-label="Open the live site">
              <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
            <button
              type="button"
              className={styles.headerIcon}
              onClick={() => void logout()}
              aria-label="Sign out of the studio"
              title="Sign out"
            >
              <LogOut size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main className={styles.studioMain}>
        {toastBar}
        <div
          id={`panel-${activeTab}`}
          aria-labelledby={`tab-${activeTab}`}
          className={styles.panel}
        >
          {activeTab === "covers" ? (
            <CoversTab
              work={draft.work}
              selectedId={selectedId}
              onSelect={setSelectedId}
              patchWork={patchWork}
              setFeatured={setFeatured}
              moveWork={moveWork}
              reorderWork={reorderWork}
              removeWork={removeWork}
              addWork={addWork}
              uploadImage={uploadImage}
              onNotify={notify}
              analytics={analytics}
              onImportFolder={importThumbnailsFolder}
            />
          ) : null}
          {activeTab === "youtube" ? (
            <YoutubeTab
              items={draft.youtube}
              work={draft.work}
              patchItem={patchYoutube}
              addItem={addYoutube}
              removeItem={removeYoutube}
              moveItem={moveYoutube}
              uploadImage={uploadImage}
              onNotify={notify}
              onImportLinks={importYoutubeLinks}
              onImportLinksFile={importYoutubeLinksFile}
            />
          ) : null}
          {activeTab === "reveals" ? (
            <RevealsTab
              comparisons={draft.comparisons}
              work={draft.work}
              patchComparison={patchComparison}
              removeComparison={removeComparison}
              addComparison={addComparison}
              uploadImage={uploadImage}
              onNotify={notify}
            />
          ) : null}
          {activeTab === "style" ? (
            <StyleTab
              settings={draft.settings}
              work={draft.work}
              patchSettings={patchSettings}
              patchStat={patchStat}
              uploadImage={uploadImage}
              onNotify={notify}
            />
          ) : null}
          {activeTab === "publish" ? (
            <PublishTab
              draft={draft}
              saved={saved}
              dirty={dirty}
              saving={saving}
              defaultPasscode={defaultPasscode}
              storage={storage}
              analytics={analytics}
              onSave={() => void save()}
              onExport={exportBackup}
              onRestoreDemo={restoreDemo}
              onResetAnalytics={() => void resetAnalytics()}
            />
          ) : null}
        </div>
        <p className={styles.lastSaved}>
          {dirty ? "Editing draft" : `Published ${formatSavedTime(saved?.updatedAt ?? "")}`}
        </p>
      </main>
    </div>
  );
}
