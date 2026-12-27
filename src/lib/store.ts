import { randomBytes } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { validateContent } from "./seed";
import { createSeedContent } from "./seed-content";
import type { SiteContent, StorageMode } from "./types";

export class StorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StorageError";
  }
}

const DATA_DIR = process.env.THUMBFOLIO_DATA_DIR
  ? path.resolve(process.env.THUMBFOLIO_DATA_DIR)
  : path.join(process.cwd(), "data");
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const CONTENT_FILE = path.join(DATA_DIR, "content.json");

const BLOB_ROOT = "thumbfolio";
const BLOB_CONTENT_PREFIX = `${BLOB_ROOT}/content-`;
const BLOB_UPLOAD_PREFIX = `${BLOB_ROOT}/uploads/`;
const IMAGE_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
};

export function blobToken(): string | undefined {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  return token ? token : undefined;
}

export function readOnlyHost(): boolean {
  return process.env.VERCEL === "1" || process.env.THUMBFOLIO_READ_ONLY === "1";
}

function uploadedTime(value: Date | string): number {
  return new Date(value).getTime();
}

export function storageMode(): StorageMode {
  if (blobToken()) return "cloud";
  return readOnlyHost() ? "read-only" : "disk";
}

export function uploadDirectory(): string {
  return UPLOAD_DIR;
}

async function readCloudContent(): Promise<SiteContent> {
  const { list } = await import("@vercel/blob");
  const result = await list({ prefix: BLOB_CONTENT_PREFIX, limit: 100, token: blobToken() });
  const latest = [...result.blobs].sort((a, b) => uploadedTime(b.uploadedAt) - uploadedTime(a.uploadedAt))[0];
  if (!latest) return createSeedContent();
  const response = await fetch(latest.url, { cache: "no-store" });
  if (!response.ok) throw new Error(`Cloud content request failed with status ${response.status}.`);
  return validateContent(await response.json());
}

async function writeCloudContent(validated: SiteContent): Promise<SiteContent> {
  const { put, list, del } = await import("@vercel/blob");
  const token = blobToken();
  const pathname = `${BLOB_CONTENT_PREFIX}${Date.now().toString(36)}-${randomBytes(4).toString("hex")}.json`;
  const created = await put(pathname, `${JSON.stringify(validated)}\n`, {
    access: "public",
    token,
    addRandomSuffix: false,
    allowOverwrite: false,
    contentType: "application/json",
  });
  try {
    const existing = await list({ prefix: BLOB_CONTENT_PREFIX, limit: 100, token });
    const newestFirst = [...existing.blobs].sort((a, b) => {
      const diff = uploadedTime(b.uploadedAt) - uploadedTime(a.uploadedAt);
      if (diff !== 0) return diff;
      if (a.url === created.url) return -1;
      if (b.url === created.url) return 1;
      return 0;
    });
    const stale = newestFirst.slice(1).map((blob) => blob.url);
    if (stale.length > 0) await del(stale, { token });
  } catch (error) {
    console.error("[thumbfolio] Could not prune older content versions.", error);
  }
  return validated;
}

async function saveCloudImage(fileName: string, data: Buffer): Promise<string> {
  const { put } = await import("@vercel/blob");
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  const blob = await put(`${BLOB_UPLOAD_PREFIX}${fileName}`, data, {
    access: "public",
    token: blobToken(),
    addRandomSuffix: false,
    allowOverwrite: false,
    contentType: IMAGE_TYPES[extension] ?? "application/octet-stream",
  });
  return blob.url;
}

async function readCloudImage(fileName: string): Promise<Buffer | null> {
  const { list } = await import("@vercel/blob");
  const result = await list({ prefix: `${BLOB_UPLOAD_PREFIX}${fileName}`, limit: 1, token: blobToken() });
  const blob = result.blobs[0];
  if (!blob) return null;
  const response = await fetch(blob.url, { cache: "no-store" });
  if (!response.ok) return null;
  return Buffer.from(await response.arrayBuffer());
}

export async function readContent(): Promise<SiteContent> {
  if (blobToken()) {
    try {
      return await readCloudContent();
    } catch (error) {
      console.error("[thumbfolio] Could not read cloud content, using seed content.", error);
      return createSeedContent();
    }
  }
  try {
    const raw = await fs.readFile(CONTENT_FILE, "utf8");
    return validateContent(JSON.parse(raw));
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code !== "ENOENT") {
      console.error("[thumbfolio] Could not read saved content, using seed content.", error);
    }
    return createSeedContent();
  }
}

export async function writeContent(content: SiteContent): Promise<SiteContent> {
  const validated = validateContent(content);
  if (blobToken()) {
    try {
      return await writeCloudContent(validated);
    } catch (error) {
      console.error("[thumbfolio] Could not save content to cloud storage.", error);
      throw new StorageError("The studio could not save to cloud storage. Check the Blob token and try again.");
    }
  }
  if (readOnlyHost()) {
    throw new StorageError(
      "This host has a read-only file system. Connect a Vercel Blob store (BLOB_READ_WRITE_TOKEN) before publishing studio edits.",
    );
  }
  const tempFile = path.join(DATA_DIR, `content-${randomBytes(4).toString("hex")}.tmp`);
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(tempFile, `${JSON.stringify(validated, null, 2)}\n`, "utf8");
    await fs.rename(tempFile, CONTENT_FILE);
  } catch (error) {
    console.error("[thumbfolio] Could not save content.", error);
    await fs.rm(tempFile, { force: true }).catch(() => undefined);
    throw new StorageError("The studio could not save to disk. Check folder permissions and try again.");
  }
  return validated;
}

export async function saveUploadedImage(fileName: string, data: Buffer): Promise<string> {
  if (blobToken()) {
    try {
      return await saveCloudImage(fileName, data);
    } catch (error) {
      console.error("[thumbfolio] Could not store upload in cloud storage.", error);
      throw new StorageError("The image could not be stored in cloud storage. Check the Blob token and try again.");
    }
  }
  if (readOnlyHost()) {
    throw new StorageError(
      "This host has a read-only file system. Connect a Vercel Blob store (BLOB_READ_WRITE_TOKEN) before uploading covers.",
    );
  }
  try {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.writeFile(path.join(UPLOAD_DIR, fileName), data, { flag: "wx" });
  } catch (error) {
    console.error("[thumbfolio] Could not store upload.", error);
    throw new StorageError("The image could not be stored. Check folder permissions and try again.");
  }
  return `/api/media/${fileName}`;
}

export async function readUploadedImage(fileName: string): Promise<Buffer | null> {
  try {
    return await fs.readFile(path.join(UPLOAD_DIR, fileName));
  } catch {
    // Not on local disk: fall through to cloud storage when configured.
  }
  if (blobToken()) {
    try {
      return await readCloudImage(fileName);
    } catch (error) {
      console.error("[thumbfolio] Could not read uploaded image from cloud storage.", error);
    }
  }
  return null;
}
