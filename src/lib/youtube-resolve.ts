import type { YoutubeItem } from "./types";
import { normalizeYoutubeUrl, youtubeVideoId } from "./youtube";

export type YoutubeLiveMeta = {
  videoId: string;
  title?: string;
  channel?: string;
  image?: string;
  views?: number;
  likes?: number;
  duration?: string;
  published?: string;
};

type CacheEntry = { at: number; value: YoutubeLiveMeta | null };

const CACHE = new Map<string, CacheEntry>();
const OK_TTL = 30 * 60 * 1000;
const FAIL_TTL = 5 * 60 * 1000;
const FETCH_MS = 4500;

function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function isoDurationToClock(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const match = value.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return undefined;
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);
  return `${String(hours * 60 + minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function clockFromSeconds(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const total = Number(value);
  if (!Number.isFinite(total)) return undefined;
  const minutes = Math.floor(total / 60);
  const seconds = Math.floor(total % 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function agoFromIso(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const then = Date.parse(value);
  if (!Number.isFinite(then)) return undefined;
  const days = Math.max(0, Math.floor((Date.now() - then) / 86_400_000));
  if (days === 0) return "Today";
  if (days === 1) return "1 day ago";
  if (days < 7) return `${days} days ago`;
  if (days < 30) {
    const weeks = Math.floor(days / 7);
    return `${weeks} week${weeks === 1 ? "" : "s"} ago`;
  }
  if (days < 365) {
    const months = Math.floor(days / 30);
    return `${months} month${months === 1 ? "" : "s"} ago`;
  }
  const years = Math.floor(days / 365);
  return `${years} year${years === 1 ? "" : "s"} ago`;
}

async function fetchJson(url: string): Promise<Record<string, unknown> | null> {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(FETCH_MS),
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

async function fetchWatchPage(videoId: string): Promise<Record<string, string | undefined> | null> {
  try {
    const response = await fetch(`https://www.youtube.com/watch?v=${videoId}&hl=en`, {
      signal: AbortSignal.timeout(FETCH_MS),
      headers: {
        accept: "text/html,application/xhtml+xml",
        "accept-language": "en-US,en;q=0.9",
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
      },
      cache: "no-store",
    });
    if (!response.ok) return null;
    const html = await response.text();
    const pick = (pattern: RegExp) => html.match(pattern)?.[1];
    const rawTitle = pick(/<meta name="title" content="([^"]+)"/);
    const rawChannel = pick(/"ownerChannelName":"([^"]+)"/);
    return {
      title: rawTitle ? decodeEntities(rawTitle) : undefined,
      channel: rawChannel ? decodeEntities(rawChannel.replace(/\\u0026/g, "&")) : undefined,
      views: pick(/"viewCount":"(\d+)"/),
      likes: pick(/"likeCount":"(\d+)"/),
      length: pick(/"lengthSeconds":"(\d+)"/),
      published: pick(/"publishDate":"([^"]+)"/) ?? pick(/"uploadDate":"([^"]+)"/),
    };
  } catch {
    return null;
  }
}

export async function resolveYoutubeMeta(videoUrlInput: string): Promise<YoutubeLiveMeta | null> {
  const videoUrl = normalizeYoutubeUrl(videoUrlInput);
  const videoId = youtubeVideoId(videoUrlInput);
  if (!videoUrl || !videoId) return null;

  const cached = CACHE.get(videoUrl);
  if (cached && Date.now() - cached.at < (cached.value ? OK_TTL : FAIL_TTL)) return cached.value;

  const resolved: YoutubeLiveMeta = { videoId };
  const oembed = await fetchJson(`https://www.youtube.com/oembed?url=${encodeURIComponent(videoUrl)}&format=json`);
  if (oembed) {
    if (typeof oembed.title === "string") resolved.title = oembed.title.slice(0, 120);
    if (typeof oembed.author_name === "string") resolved.channel = oembed.author_name.slice(0, 40);
  }

  let gotStats = false;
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
      gotStats = true;
    }
  }

  if (!gotStats) {
    const page = await fetchWatchPage(videoId);
    if (page) {
      if (!resolved.title && page.title) resolved.title = page.title.slice(0, 120);
      if (!resolved.channel && page.channel) resolved.channel = page.channel.slice(0, 40);
      if (page.views) resolved.views = Math.max(0, Math.round(Number(page.views)));
      if (page.likes) resolved.likes = Math.max(0, Math.round(Number(page.likes)));
      const duration = clockFromSeconds(page.length);
      if (duration) resolved.duration = duration;
      const published = agoFromIso(page.published);
      if (published) resolved.published = published;
    }
  }

  if (resolved.title || resolved.views !== undefined) {
    resolved.image = `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`;
  }

  const value = resolved.title || resolved.channel || resolved.views !== undefined ? resolved : null;
  CACHE.set(videoUrl, { at: Date.now(), value });
  return value;
}

export async function enrichYoutubeItems(items: YoutubeItem[]): Promise<YoutubeItem[]> {
  const linked = items.filter((item) => item.videoUrl);
  if (!linked.length) return items;

  const settled = await Promise.race([
    Promise.allSettled(linked.map((item) => resolveYoutubeMeta(item.videoUrl))),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), 5200)),
  ]);
  if (!settled) return items;

  const metaById = new Map<string, YoutubeLiveMeta>();
  linked.forEach((item, index) => {
    const result = settled[index];
    if (result.status === "fulfilled" && result.value) metaById.set(item.id, result.value);
  });
  if (!metaById.size) return items;

  return items.map((item) => {
    const meta = metaById.get(item.id);
    if (!meta) return item;
    return {
      ...item,
      title: meta.title || item.title,
      channel: meta.channel || item.channel,
      liveImage: meta.image || `https://i.ytimg.com/vi/${meta.videoId}/maxresdefault.jpg`,
      views: meta.views ?? item.views,
      likes: meta.likes ?? item.likes,
      duration: meta.duration || item.duration,
      published: meta.published || item.published,
    };
  });
}
