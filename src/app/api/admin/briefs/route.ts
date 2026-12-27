import { NextResponse } from "next/server";
import { isAdmin, isSameOrigin } from "@/lib/auth";
import { clearBriefs, readBriefs } from "@/lib/briefs";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Studio sign-in required." }, { status: 401 });
  }
  const briefs = await readBriefs();
  return NextResponse.json({ briefs }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Studio sign-in required." }, { status: 401 });
  }
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Request origin was not accepted." }, { status: 403 });
  }
  await clearBriefs();
  return NextResponse.json({ briefs: [] }, { headers: { "Cache-Control": "no-store" } });
}
