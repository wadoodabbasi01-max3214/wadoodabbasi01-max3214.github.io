import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE,
  checkPasscode,
  cookieOptions,
  createSessionToken,
  isAdmin,
  isDefaultPasscode,
  isSecureRequest,
  isStudioLocked,
} from "@/lib/auth";
import { storageMode } from "@/lib/store";

export const dynamic = "force-dynamic";

type Attempt = { count: number; resetAt: number };
const attempts = new Map<string, Attempt>();
const MAX_ATTEMPTS = 8;
const WINDOW_MS = 5 * 60 * 1000;

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
}

function tooManyAttempts(key: string): boolean {
  const record = attempts.get(key);
  if (!record) return false;
  if (Date.now() > record.resetAt) {
    attempts.delete(key);
    return false;
  }
  return record.count >= MAX_ATTEMPTS;
}

function recordFailure(key: string) {
  const now = Date.now();
  const record = attempts.get(key);
  if (!record || now > record.resetAt) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    record.count += 1;
  }
}

export async function GET() {
  return NextResponse.json(
    {
      authenticated: await isAdmin(),
      defaultPasscode: isDefaultPasscode(),
      locked: isStudioLocked(),
      storage: storageMode(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  if (isStudioLocked()) {
    return NextResponse.json(
      {
        error: "Studio sign-in is locked on this host. Set ADMIN_PASSWORD in the hosting settings, then reload.",
        locked: true,
      },
      { status: 423 },
    );
  }

  const key = clientKey(request);
  if (tooManyAttempts(key)) {
    return NextResponse.json(
      { error: "Too many attempts. Wait a few minutes and try again." },
      { status: 429 },
    );
  }

  let password = "";
  try {
    const body = (await request.json()) as { password?: unknown };
    password = typeof body.password === "string" ? body.password : "";
  } catch {
    return NextResponse.json({ error: "Enter your studio passcode." }, { status: 400 });
  }

  if (!password || !checkPasscode(password)) {
    recordFailure(key);
    return NextResponse.json({ error: "That passcode is not right. Try again." }, { status: 401 });
  }

  attempts.delete(key);
  const response = NextResponse.json({
    authenticated: true,
    defaultPasscode: isDefaultPasscode(),
    locked: false,
    storage: storageMode(),
  });
  response.cookies.set(ADMIN_COOKIE, createSessionToken(), cookieOptions(isSecureRequest(request)));
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false });
  response.cookies.set(ADMIN_COOKIE, "", { path: "/", maxAge: 0 });
  return response;
}
