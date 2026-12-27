import { randomBytes } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { blobToken, readOnlyHost } from "./store";
import type { AnalyticsSnapshot } from "./types";

const DATA_DIR = process.env.THUMBFOLIO_DATA_DIR
  ? path.resolve(process.env.THUMBFOLIO_DATA_DIR)
  : path.join(process.cwd(), "data");
const ANALYTICS_FILE = path.join(DATA_DIR, "analytics.json");
const BLOB_KEY = "thumbfolio/analytics.json";

type Stored = AnalyticsSnapshot;

function emptySnapshot(): Stored {
  return { views: 0, opens: {} };
}

function normalize(input: unknown): Stored {
  const snapshot = emptySnapshot();
  if (!input || typeof input !== "object") return snapshot;
  const record = input as Record<string, unknown>;
  if (typeof record.views === "number" && Number.isFinite(record.views) && record.views >= 0) {
    snapshot.views = Math.floor(record.views);
  }
  if (record.opens && typeof record.opens === "object") {
    for (const [id, value] of Object.entries(record.opens as Record<string, unknown>)) {
      if (/^[A-Za-z0-9_-]{1,64}$/.test(id) && typeof value === "number" && Number.isFinite(value) && value >= 0) {
        snapshot.opens[id] = Math.floor(value);
      }
    }
  }
  return snapshot;
}

async function readStored(): Promise<Stored> {
  const token = blobToken();
  if (token) {
    try {
      const { list } = await import("@vercel/blob");
      const result = await list({ prefix: BLOB_KEY, limit: 1, token });
      const blob = result.blobs[0];
      if (!blob) return emptySnapshot();
      const response = await fetch(blob.url, { cache: "no-store" });
      if (!response.ok) return emptySnapshot();
      return normalize(await response.json());
    } catch (error) {
      console.error("[thumbfolio] Could not read visit counters from cloud storage.", error);
      return emptySnapshot();
    }
  }
  try {
    return normalize(JSON.parse(await fs.readFile(ANALYTICS_FILE, "utf8")));
  } catch {
    return emptySnapshot();
  }
}

async function writeStored(snapshot: Stored): Promise<void> {
  const token = blobToken();
  if (token) {
    const { put } = await import("@vercel/blob");
    await put(BLOB_KEY, `${JSON.stringify(snapshot)}\n`, {
      access: "public",
      token,
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
    });
    return;
  }
  if (readOnlyHost()) return;
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempFile = path.join(DATA_DIR, `analytics-${randomBytes(4).toString("hex")}.tmp`);
  try {
    await fs.writeFile(tempFile, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
    await fs.rename(tempFile, ANALYTICS_FILE);
  } catch (error) {
    await fs.rm(tempFile, { force: true }).catch(() => undefined);
    throw error;
  }
}

export async function readAnalytics(): Promise<AnalyticsSnapshot> {
  return readStored();
}

export async function recordEvent(type: "view" | "open", id?: string): Promise<void> {
  const snapshot = await readStored();
  if (type === "view") snapshot.views += 1;
  else if (id) snapshot.opens[id] = (snapshot.opens[id] ?? 0) + 1;
  else return;
  await writeStored(snapshot);
}

export async function resetAnalytics(): Promise<AnalyticsSnapshot> {
  const snapshot = emptySnapshot();
  await writeStored(snapshot);
  return snapshot;
}
