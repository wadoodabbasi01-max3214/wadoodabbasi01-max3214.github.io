import { NextResponse } from "next/server";
import { isAdmin, isSameOrigin } from "@/lib/auth";
import { ContentError, validateContent } from "@/lib/seed";
import { StorageError, readContent, writeContent } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Studio sign-in required." }, { status: 401 });
  }
  const content = await readContent();
  return NextResponse.json(content, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Studio sign-in required." }, { status: 401 });
  }
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Request origin was not accepted." }, { status: 403 });
  }
  const length = Number(request.headers.get("content-length") || "0");
  if (length > 1_000_000) {
    return NextResponse.json({ error: "That content payload is too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The content could not be read." }, { status: 400 });
  }

  try {
    const validated = validateContent(body);
    const saved = await writeContent(validated);
    return NextResponse.json(saved, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof ContentError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof StorageError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("[thumbfolio] Save failed.", error);
    return NextResponse.json({ error: "The studio could not save your changes." }, { status: 500 });
  }
}
