import { NextResponse } from "next/server";
import { recordEvent } from "@/lib/analytics";
import { isSameOrigin } from "@/lib/auth";
import { readContent } from "@/lib/store";

export const dynamic = "force-dynamic";

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return new NextResponse(null, { status: 403 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  if (!body || typeof body !== "object") return new NextResponse(null, { status: 400 });
  const { type, id } = body as { type?: unknown; id?: unknown };

  try {
    const content = await readContent();
    if (!content.settings.analytics) return new NextResponse(null, { status: 204 });
    if (type === "view") {
      await recordEvent("view");
    } else if (type === "open" && typeof id === "string" && ID_PATTERN.test(id)) {
      const exists = content.work.some((item) => item.id === id && item.visible);
      if (!exists) return new NextResponse(null, { status: 204 });
      await recordEvent("open", id);
    } else {
      return new NextResponse(null, { status: 400 });
    }
  } catch (error) {
    console.error("[thumbfolio] Could not record a visit.", error);
  }
  return new NextResponse(null, { status: 204 });
}
