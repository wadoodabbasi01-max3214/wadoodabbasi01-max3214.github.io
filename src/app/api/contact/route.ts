import { NextResponse } from "next/server";
import { isSameOrigin } from "@/lib/auth";
import { readContent } from "@/lib/store";
import { addBrief } from "@/lib/briefs";

export const dynamic = "force-dynamic";

type Attempt = { count: number; resetAt: number };
const attempts = new Map<string, Attempt>();
const MAX_MESSAGES = 5;
const WINDOW_MS = 10 * 60 * 1000;

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
}

function allowedToSend(key: string): boolean {
  const now = Date.now();
  const record = attempts.get(key);
  if (!record || now > record.resetAt) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (record.count >= MAX_MESSAGES) return false;
  record.count += 1;
  return true;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Request origin was not accepted." }, { status: 403 });
  }
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object") throw new Error("not an object");
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "The message could not be read." }, { status: 400 });
  }

  // Honeypot: bots fill the hidden field; show success and drop the message.
  if (clean(body.website, 200)) {
    return NextResponse.json({ ok: true });
  }

  const isBrief = body.kind === "brief";
  const email = clean(body.email, 160);
  const message = clean(body.message, 2000);
  const briefTitle = clean(body.title, 160);
  const briefInspiration = clean(body.inspiration, 1200);
  const briefPictures = Array.isArray(body.pictures)
    ? body.pictures.map((p) => clean(p, 120)).filter(Boolean).slice(0, 8)
    : [];
  const name = isBrief ? `Brief (${email || "no email"})`.slice(0, 80) : clean(body.name, 80);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return NextResponse.json({ error: "Add an email so I can reply." }, { status: 400 });
  }
  if (isBrief) {
    if (briefTitle.length < 2) {
      return NextResponse.json({ error: "Add the video title." }, { status: 400 });
    }
  } else {
    if (name.length < 2) {
      return NextResponse.json({ error: "Add your name so I know who is writing." }, { status: 400 });
    }
    if (message.length < 10) {
      return NextResponse.json({ error: "Tell me a little more about the project (at least 10 characters)." }, { status: 400 });
    }
  }

  if (!allowedToSend(clientKey(request))) {
    return NextResponse.json({ error: "Too many messages sent from here. Try again in a few minutes." }, { status: 429 });
  }

  const content = await readContent();
  const settings = content.settings;

  if (isBrief) {
    try {
      await addBrief({ email, title: briefTitle, pictures: briefPictures, inspiration: briefInspiration });
    } catch (error) {
      console.error("[thumbforge] Could not store brief.", error);
    }
  } else if (!settings.contactForm || !settings.contactEmail) {
    return NextResponse.json({ error: "The contact form is not switched on for this site." }, { status: 404 });
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.CONTACT_FROM_EMAIL?.trim() || "Thumbforge <onboarding@resend.dev>";
  if (!apiKey || !settings.contactEmail) {
    if (isBrief) return NextResponse.json({ ok: true, stored: true });
    return NextResponse.json(
      { error: "Email delivery is not connected yet. Use the email button to write directly." },
      { status: 503 },
    );
  }

  const briefMessage = isBrief
    ? `Video title: ${briefTitle}\nPictures: ${briefPictures.length ? briefPictures.join(", ") : "none sent yet"}\n\nInspiration:\n${briefInspiration || "—"}`
    : message;
  const subject = isBrief
    ? `New thumbnail brief: ${briefTitle} (${settings.siteName})`
    : `New project enquiry from ${name} (${settings.siteName})`;
  const html = `
    <div style="font-family:system-ui,sans-serif;line-height:1.55;color:#111">
      <p><strong>Name:</strong> ${escapeHtml(name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(email)}</p>
      <p><strong>Message:</strong></p>
      <p style="white-space:pre-wrap">${escapeHtml(briefMessage)}</p>
    </div>
  `;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [settings.contactEmail],
        reply_to: email,
        subject,
        html,
      }),
    });
    if (!response.ok) {
      console.error("[thumbfolio] Contact email delivery failed.", response.status);
      return NextResponse.json({ error: "The message could not be sent just now. Try again or use the email button." }, { status: 502 });
    }
  } catch (error) {
    console.error("[thumbfolio] Contact email delivery failed.", error);
    return NextResponse.json({ error: "The message could not be sent just now. Try again or use the email button." }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
