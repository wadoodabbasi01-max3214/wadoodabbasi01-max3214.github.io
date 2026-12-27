const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "www.youtu.be",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);

export function youtubeVideoId(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (!YOUTUBE_HOSTS.has(url.hostname.toLowerCase())) return null;

  let id = "";
  if (url.hostname.toLowerCase().endsWith("youtu.be")) {
    id = url.pathname.split("/").filter(Boolean)[0] ?? "";
  } else {
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts[0] === "watch") id = url.searchParams.get("v") ?? "";
    else if (["shorts", "embed", "live", "v"].includes(parts[0] ?? "")) id = parts[1] ?? "";
  }
  return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}

export function normalizeYoutubeUrl(input: string): string | null {
  const raw = input.trim();
  if (!raw) return "";
  const id = youtubeVideoId(raw);
  if (!id) return null;
  return `https://www.youtube.com/watch?v=${id}`;
}

export function youtubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`;
}

export function youtubeEmbedUrl(input: string): string | null {
  const id = youtubeVideoId(input);
  return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
}

export type ParsedYoutubeLinks = { links: string[]; invalid: string[]; duplicates: number };

// One link per line (or several per line separated by spaces or commas); "#" starts a comment.
export function parseYoutubeLines(text: string): ParsedYoutubeLinks {
  const links: string[] = [];
  const invalid: string[] = [];
  const seen = new Set<string>();
  let duplicates = 0;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, "").trim();
    if (!line) continue;
    const bad: string[] = [];
    let found = 0;
    for (const token of line.split(/[\s,;]+/)) {
      if (!token) continue;
      const id = youtubeVideoId(token);
      if (!id) {
        bad.push(token);
        continue;
      }
      found += 1;
      if (seen.has(id)) {
        duplicates += 1;
        continue;
      }
      seen.add(id);
      links.push(`https://www.youtube.com/watch?v=${id}`);
    }
    if (found === 0) invalid.push(line.slice(0, 120));
    else invalid.push(...bad.map((token) => token.slice(0, 120)));
  }
  return { links, invalid, duplicates };
}

export function formatViewCount(views: number): string {
  if (views >= 1_000_000_000) return `${(views / 1_000_000_000).toFixed(1).replace(/\.0$/, "")}B`;
  if (views >= 1_000_000) return `${(views / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (views >= 1_000) return `${(views / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(Math.max(0, Math.round(views)));
}

export function formatCtr(ctr: number): string {
  return `${Number(ctr.toFixed(1))}%`;
}
