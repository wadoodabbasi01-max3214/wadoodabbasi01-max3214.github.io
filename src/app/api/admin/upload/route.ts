import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { isAdmin, isSameOrigin } from "@/lib/auth";
import { StorageError, saveUploadedImage } from "@/lib/store";

export const dynamic = "force-dynamic";

const MAX_BYTES = 8 * 1024 * 1024;

type ImageKind = { ext: string; mime: string };

function detectImage(buffer: Buffer): ImageKind | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: "png", mime: "image/png" };
  }
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return { ext: "webp", mime: "image/webp" };
  }
  if (buffer.length >= 12 && buffer.toString("ascii", 4, 8) === "ftyp") {
    const brand = buffer.toString("ascii", 8, 12);
    if (brand === "avif" || brand === "avis") {
      return { ext: "avif", mime: "image/avif" };
    }
  }
  return null;
}

export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Studio sign-in required." }, { status: 401 });
  }
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Request origin was not accepted." }, { status: 403 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "The upload could not be read." }, { status: 400 });
  }

  const entry = form.get("file");
  if (!(entry instanceof File)) {
    return NextResponse.json({ error: "Choose an image file to upload." }, { status: 400 });
  }
  if (entry.size === 0) {
    return NextResponse.json({ error: "That file is empty." }, { status: 400 });
  }
  if (entry.size > MAX_BYTES) {
    return NextResponse.json({ error: "Images must be 8 MB or smaller." }, { status: 413 });
  }

  const buffer = Buffer.from(await entry.arrayBuffer());
  const kind = detectImage(buffer);
  if (!kind) {
    return NextResponse.json(
      { error: "Use a JPEG, PNG, WebP or AVIF image." },
      { status: 415 },
    );
  }

  const fileName = `${Date.now().toString(36)}-${randomBytes(5).toString("hex")}.${kind.ext}`;
  try {
    const url = await saveUploadedImage(fileName, buffer);
    return NextResponse.json({ url, name: fileName, size: buffer.length, type: kind.mime });
  } catch (error) {
    if (error instanceof StorageError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("[thumbfolio] Upload failed.", error);
    return NextResponse.json({ error: "The image could not be uploaded." }, { status: 500 });
  }
}
