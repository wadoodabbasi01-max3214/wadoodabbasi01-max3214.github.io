import { NextResponse } from "next/server";
import { readAnalytics, resetAnalytics } from "@/lib/analytics";
import { isAdmin, isSameOrigin } from "@/lib/auth";
import { storageMode } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Studio sign-in required." }, { status: 401 });
  }
  const snapshot = await readAnalytics();
  return NextResponse.json(
    { ...snapshot, storage: storageMode(), emailConfigured: Boolean(process.env.RESEND_API_KEY?.trim()) },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function DELETE(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Studio sign-in required." }, { status: 401 });
  }
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Request origin was not accepted." }, { status: 403 });
  }
  const snapshot = await resetAnalytics();
  return NextResponse.json(snapshot, { headers: { "Cache-Control": "no-store" } });
}
