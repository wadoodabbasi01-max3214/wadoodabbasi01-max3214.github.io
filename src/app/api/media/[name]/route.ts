import { readUploadedImage } from "@/lib/store";

export const dynamic = "force-dynamic";

const MIME_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
};

export async function GET(_request: Request, context: { params: Promise<{ name: string }> }) {
  const { name } = await context.params;
  const match = /^[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp|avif)$/i.exec(name);
  if (!match) {
    return new Response("Not found", { status: 404 });
  }

  const file = await readUploadedImage(name);
  if (!file) {
    return new Response("Not found", { status: 404 });
  }

  const ext = match[1].toLowerCase();
  return new Response(new Uint8Array(file), {
    status: 200,
    headers: {
      "Content-Type": MIME_TYPES[ext],
      "Content-Length": String(file.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
