import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { isAdmin, isSameOrigin } from "@/lib/auth";
import { StorageError, saveUploadedImage } from "@/lib/store";
import { normalizeYoutubeUrl, youtubeVideoId } from "@/lib/youtube";

export const dynamic = "force-dynamic";

type Resolved = {
  videoUrl: string;
  videoId: string;
  title?: string;
  channel?: string;
  image?: string;
  views?: number;
  likes?: number;
  duration?: string;
  published?: string;
};

function detectImage(buffer: Buffer): string | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "jpg";
  if (buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return "png";
  if (buffer.length >= 12 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

function isoDurationToClock(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const match = value.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return undefined;
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);
  const totalMinutes = hours * 60 + minutes;
  return `${String(totalMinutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function agoFromIso(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const then = Date.parse(value);
  if (!Number.isFinite(then)) return undefined;
  const days = Math.max(0, Math.floor((Date.now() - then) / 86_400_000));
  if (days === 0) return "Today";
  if (days === 1) return "1 day ago";
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} week${Math.floor(days / 7) === 1 ? "" : "s"} ago`;
  if (days < 365) return `${Math.floor(days / 30)} month${Math.floor(days / 30) === 1 ? "" : "s"} ago`;
  const years = Math.floor(days / 365);
  return `${years} year${years === 1 ? "" : "s"} ago`;
}

async function fetchJson(url: string): Promise<Record<string, unknown> | null> {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(8000),
      headers: { accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) return null;
    const data = await response.json();
    return data && typeof data === "object" ? (data as Record<string, unknown>) : null;
  } catch {
    return null;
  }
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
  const raw = body && typeof body === "object" && "url" in body ? String((body as { url: unknown }).url ?? "") : "";
  const videoUrl = normalizeYoutubeUrl(raw);
  const videoId = youtubeVideoId(raw);
  if (!videoUrl || !videoId) {
    return NextResponse.json(
      { error: "Paste a full youtube.com/watch, youtu.be or YouTube Shorts video link." },
      { status: 400 },
    );
  }

  const resolved: Resolved = { videoUrl, videoId };

  const oembed = await fetchJson(
    `https://www.youtube.com/oembed?url=${encodeURIComponent(videoUrl)}&format=json`,
  );
  if (oembed) {
    if (typeof oembed.title === "string") resolved.title = oembed.title.slice(0, 120);
    if (typeof oembed.author_name === "string") resolved.channel = oembed.author_name.slice(0, 40);
  }

  const apiKey = process.env.YOUTUBE_API_KEY;
  if (apiKey) {
    const stats = await fetchJson(
      `https://www.googleapis.com/youtube/v3/videos?part=snippet%2Cstatistics%2CcontentDetails&id=${videoId}&key=${encodeURIComponent(apiKey)}`,
    );
    const item = Array.isArray(stats?.items) ? (stats.items[0] as Record<string, unknown> | undefined) : undefined;
    if (item) {
      const snippet = item.snippet as Record<string, unknown> | undefined;
      const statistics = item.statistics as Record<string, unknown> | undefined;
      const details = item.contentDetails as Record<string, unknown> | undefined;
      if (!resolved.title && typeof snippet?.title === "string") resolved.title = snippet.title.slice(0, 120);
      if (!resolved.channel && typeof snippet?.channelTitle === "string") resolved.channel = snippet.channelTitle.slice(0, 40);
      const views = Number(statistics?.viewCount);
      const likes = Number(statistics?.likeCount);
      if (Number.isFinite(views)) resolved.views = Math.max(0, Math.round(views));
      if (Number.isFinite(likes)) resolved.likes = Math.max(0, Math.round(likes));
      const duration = isoDurationToClock(typeof details?.duration === "string" ? details.duration : undefined);
      if (duration) resolved.duration = duration;
      const published = agoFromIso(typeof snippet?.publishedAt === "string" ? snippet.publishedAt : undefined);
      if (published) resolved.published = published;
    }
  }

  for (const name of ["maxresdefault.jpg", "hqdefault.jpg"]) {
    try {
      const response = await fetch(`https://i.ytimg.com/vi/${videoId}/${name}`, {
        signal: AbortSignal.timeout(8000),
        cache: "no-store",
      });
      if (!response.ok) continue;
      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length === 0 || buffer.length > 6 * 1024 * 1024) continue;
      const ext = detectImage(buffer);
      if (!ext) continue;
      const fileName = `yt-${Date.now().toString(36)}-${randomBytes(4).toString("hex")}.${ext}`;
      resolved.image = await saveUploadedImage(fileName, buffer);
      break;
    } catch (error) {
      if (error instanceof StorageError) {
        return NextResponse.json({ error: error.message }, { status: 503 });
      }
    }
  }

  return NextResponse.json(resolved);
}
