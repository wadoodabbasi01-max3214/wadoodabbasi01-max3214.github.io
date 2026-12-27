// Drop-folder inbox: plain rules for reading thumbnails placed in the project folder.

export const THUMBNAIL_FOLDER = "public/thumbnails";
export const YOUTUBE_LINKS_FILE = "data/youtube-links.txt";
export const MAX_FOLDER_THUMBNAILS = 200;

const IMAGE_EXT = /\.(png|jpe?g|webp|avif)$/i;
const SAFE_IMAGE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*\.(png|jpe?g|webp|avif)$/i;

export function isImageFileName(name: string): boolean {
  if (!name || name.startsWith(".") || name.startsWith("_")) return false;
  if (name.includes("/") || name.includes("\\")) return false;
  return IMAGE_EXT.test(name);
}

export function isSafeImageName(name: string): boolean {
  return SAFE_IMAGE_NAME.test(name) && !name.includes("..");
}

export function safeThumbnailName(name: string): string {
  if (isSafeImageName(name)) return name;
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  const rawExt = dot > 0 ? name.slice(dot).toLowerCase() : "";
  const ext = rawExt === ".jpeg" ? ".jpg" : IMAGE_EXT.test(rawExt) ? rawExt : ".png";
  const slug = base
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase()
    .slice(0, 56);
  return `${slug || "cover"}${ext}`;
}

export function uniqueThumbnailName(name: string, taken: Set<string>): string {
  const safe = safeThumbnailName(name);
  if (!taken.has(safe)) return safe;
  const dot = safe.lastIndexOf(".");
  const base = dot > 0 ? safe.slice(0, dot) : safe;
  const ext = dot > 0 ? safe.slice(dot) : "";
  for (let n = 2; n < 1000; n++) {
    const candidate = `${base}-${n}${ext}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${base}-${Date.now().toString(36)}${ext}`;
}

export function thumbnailPath(name: string): string {
  return `/thumbnails/${safeThumbnailName(name)}`;
}
