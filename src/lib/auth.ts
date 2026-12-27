import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "tf_studio";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const DEFAULT_PASSCODE = "thumbfolio";

export function isDefaultPasscode(): boolean {
  return !process.env.ADMIN_PASSWORD;
}

export function isStudioLocked(): boolean {
  if (process.env.ADMIN_PASSWORD) return false;
  return process.env.VERCEL === "1" || process.env.THUMBFOLIO_LOCK_STUDIO === "1";
}

function passcode(): string {
  return process.env.ADMIN_PASSWORD || DEFAULT_PASSCODE;
}

function signingSecret(): string {
  return process.env.ADMIN_SECRET || `thumbfolio-session-key:${passcode()}`;
}

function digest(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

function signature(payload: string): string {
  return createHmac("sha256", signingSecret()).update(payload, "utf8").digest("hex");
}

export function checkPasscode(input: string): boolean {
  const a = digest(input);
  const b = digest(passcode());
  return timingSafeEqual(a, b);
}

export function createSessionToken(now = Date.now()): string {
  const payload = `studio.${now + SESSION_TTL_MS}`;
  return `${payload}.${signature(payload)}`;
}

export function verifySessionToken(token: string | undefined, now = Date.now()): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "studio") return false;
  const expires = Number(parts[1]);
  if (!Number.isFinite(expires) || expires < now) return false;
  const payload = `${parts[0]}.${parts[1]}`;
  const expected = signature(payload);
  const given = parts[2];
  if (given.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(given, "utf8"), Buffer.from(expected, "utf8"));
}

export async function isAdmin(): Promise<boolean> {
  const jar = await cookies();
  return verifySessionToken(jar.get(ADMIN_COOKIE)?.value);
}

export function cookieOptions(secure: boolean) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure,
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  };
}

export function isSecureRequest(request: Request): boolean {
  const forwarded = request.headers.get("x-forwarded-proto");
  if (forwarded) return forwarded.split(",")[0].trim() === "https";
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return false;
  }
}

export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    return Boolean(host) && originHost === host;
  } catch {
    return false;
  }
}
