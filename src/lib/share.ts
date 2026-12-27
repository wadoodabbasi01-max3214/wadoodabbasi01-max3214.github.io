import { promises as fs } from "node:fs";
import path from "node:path";
import { readUploadedImage } from "./store";

const MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
};

function dataUri(buffer: Buffer, mime: string): string {
  return `data:${mime};base64,${buffer.toString("base64")}`;
}

function mimeFromPath(filePath: string): string | null {
  const ext = filePath.split("?")[0].split(".").pop()?.toLowerCase() ?? "";
  return MIME[ext] ?? null;
}

export async function coverDataUrl(image: string): Promise<string | null> {
  if (!image) return null;
  try {
    if (image.startsWith("/api/media/")) {
      const name = decodeURIComponent(image.slice("/api/media/".length));
      const buffer = await readUploadedImage(name);
      return buffer ? dataUri(buffer, mimeFromPath(name) ?? "image/jpeg") : null;
    }
    if (image.startsWith("/")) {
      const clean = decodeURIComponent(image.split("?")[0]).replace(/^\/+/, "");
      if (clean.includes("..")) return null;
      const buffer = await fs.readFile(path.join(process.cwd(), "public", clean));
      return dataUri(buffer, mimeFromPath(clean) ?? "image/jpeg");
    }
    if (image.startsWith("https://")) {
      const response = await fetch(image, { cache: "no-store" });
      if (!response.ok) return null;
      const type = response.headers.get("content-type") ?? "image/jpeg";
      const buffer = Buffer.from(await response.arrayBuffer());
      return dataUri(buffer, type);
    }
  } catch {
    return null;
  }
  return null;
}
