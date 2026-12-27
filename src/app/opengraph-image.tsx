import { ImageResponse } from "next/og";
import { coverDataUrl } from "@/lib/share";
import { readContent } from "@/lib/store";
import { ensureContrast, getTheme, bestInk } from "@/lib/theme";

export const dynamic = "force-dynamic";
export const alt = "Thumbforge share card — headline and featured thumbnail";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  let siteName = "Thumbforge";
  let headline = "Thumbnails people";
  let headlineAccent = "click.";
  let eyebrow = "3,000+ thumbnails";
  let bg = "#F5F5F7";
  let text = "#1D1D1F";
  let muted = "#6E6E73";
  let surface = "#FFFFFF";
  let accent = "#0071E3";
  let cover: string | null = null;
  let coverAlt = "Featured thumbnail";

  try {
    const content = await readContent();
    const theme = getTheme(content.settings.theme);
    siteName = content.settings.siteName;
    headline = content.settings.headline;
    headlineAccent = content.settings.headlineAccent;
    eyebrow = content.settings.eyebrow;
    bg = theme.bg;
    text = theme.text;
    muted = theme.muted;
    surface = theme.surface;
    accent = ensureContrast(content.settings.accent, theme.bg, 3);
    const visible = content.work.filter((item) => item.visible);
    const featured = visible.find((item) => item.featured) ?? visible[0];
    if (featured) {
      cover = await coverDataUrl(featured.image);
      coverAlt = featured.alt || `${featured.title} thumbnail`;
    }
  } catch {
    // Fall back to the house defaults if saved content cannot be read.
  }

  const accentInk = bestInk(accent);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 56,
          padding: "64px 72px",
          background: `radial-gradient(circle at 82% 18%, ${accent}55 0%, transparent 55%), ${bg}`,
          color: text,
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 22, maxWidth: 560 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 14, height: 14, borderRadius: 99, background: accent, display: "flex" }} />
            <div style={{ fontSize: 22, letterSpacing: 4, textTransform: "uppercase", color: muted, display: "flex" }}>
              {eyebrow || siteName}
            </div>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 82,
              fontWeight: 800,
              lineHeight: 0.98,
              letterSpacing: -3,
            }}
          >
            <div style={{ display: "flex" }}>{headline}</div>
            <div style={{ display: "flex", color: accent }}>{headlineAccent}</div>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              marginTop: 8,
              padding: "10px 22px",
              borderRadius: 99,
              background: accent,
              color: accentInk,
              fontSize: 24,
              fontWeight: 700,
              alignSelf: "flex-start",
            }}
          >
            {siteName}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            width: 520,
            height: 292,
            padding: 10,
            borderRadius: 26,
            background: surface,
            border: `2px solid ${accent}88`,
            boxShadow: `0 30px 80px ${accent}44`,
            transform: "rotate(-3deg)",
            overflow: "hidden",
          }}
        >
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cover}
              alt={coverAlt}
              width={500}
              height={272}
              style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 18 }}
            />
          ) : (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "100%",
                height: "100%",
                fontSize: 28,
                color: muted,
              }}
            >
              {siteName}
            </div>
          )}
        </div>
      </div>
    ),
    size,
  );
}
