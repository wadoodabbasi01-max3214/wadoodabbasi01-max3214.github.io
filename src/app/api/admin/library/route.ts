import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { isAdmin, isSameOrigin } from "@/lib/auth";
import {
  MAX_FOLDER_THUMBNAILS,
  THUMBNAIL_FOLDER,
  YOUTUBE_LINKS_FILE,
  isImageFileName,
  isSafeImageName,
  safeThumbnailName,
  uniqueThumbnailName,
} from "@/lib/inbox";
import type { WorkItem } from "@/lib/types";
import { makeId, titleFromFileName } from "@/lib/utils";
import { parseYoutubeLines } from "@/lib/youtube";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const thumbDir = path.join(process.cwd(), THUMBNAIL_FOLDER);
const linksFile = path.join(process.cwd(), YOUTUBE_LINKS_FILE);

async function listSourceFiles(): Promise<string[]> {
  try {
    const entries = await fs.readdir(thumbDir, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && isImageFileName(entry.name))
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
      .slice(0, MAX_FOLDER_THUMBNAILS);
  } catch {
    return [];
  }
}

async function readLinksText(): Promise<string> {
  try {
    return await fs.readFile(linksFile, "utf8");
  } catch {
    return "";
  }
}

async function importThumbnails(): Promise<WorkItem[]> {
  const files = await listSourceFiles();
  const taken = new Set<string>();
  try {
    for (const name of await fs.readdir(thumbDir)) taken.add(name);
  } catch {
    // folder missing: nothing to import
  }
  const items: WorkItem[] = [];
  for (const source of files) {
    const sourcePath = path.join(thumbDir, source);
    let target = safeThumbnailName(source);
    if (!isSafeImageName(source)) {
      const preferred = safeThumbnailName(source);
      const sourceStat = await fs.stat(sourcePath).catch(() => null);
      const existingStat = taken.has(preferred) ? await fs.stat(path.join(thumbDir, preferred)).catch(() => null) : null;
      const reuse = existingStat !== null && sourceStat !== null && sourceStat.size === existingStat.size;
      target = !taken.has(preferred) || reuse ? preferred : uniqueThumbnailName(preferred, taken);
      if (!reuse) {
        try {
          await fs.copyFile(sourcePath, path.join(thumbDir, target));
        } catch {
          continue;
        }
      }
    }
    taken.add(target);
    const title = titleFromFileName(source);
    items.push({
      id: makeId("w"),
      title,
      category: "Thumbnail",
      image: `/thumbnails/${target}`,
      headline: "",
      result: "",
      views: "",
      description: "",
      alt: `${title} thumbnail`,
      featured: false,
      visible: true,
    });
  }
  return items;
}

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Studio sign-in required." }, { status: 401 });
  }
  const files = await listSourceFiles();
  const parsed = parseYoutubeLines(await readLinksText());
  return NextResponse.json({
    thumbnailFolder: THUMBNAIL_FOLDER,
    youtubeLinksFile: YOUTUBE_LINKS_FILE,
    thumbnails: files,
    youtube: parsed,
  });
}

export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Studio sign-in required." }, { status: 401 });
  }
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Request origin was not accepted." }, { status: 403 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body was not valid." }, { status: 400 });
  }
  const action =
    body && typeof body === "object" && "action" in body ? String((body as { action: unknown }).action ?? "") : "";
  if (action === "thumbnails") {
    const items = await importThumbnails();
    return NextResponse.json({ items });
  }
  if (action === "youtube") {
    const parsed = parseYoutubeLines(await readLinksText());
    return NextResponse.json(parsed);
  }
  return NextResponse.json({ error: "Unknown library action." }, { status: 400 });
}
