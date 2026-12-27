import type { Metadata, Viewport } from "next";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource-variable/dm-sans/wght.css";
import "./globals.css";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
  (process.env.STATIC_EXPORT === "1" ? "https://wadoodabbasi01-max3214.github.io" : "") ||
  "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Thumbforge — Thumbnails that win the click.",
  description: "Hand-made thumbnails and titles, delivered in 48 hours.",
  applicationName: "Thumbforge",
  openGraph: {
    title: "Thumbforge — Thumbnails that win the click.",
    description: "Hand-made thumbnails and titles, delivered in 48 hours.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Thumbforge — Thumbnails that win the click.",
    description: "Hand-made thumbnails and titles, delivered in 48 hours.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#06070C",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <noscript>
          <style>{".introCover{display:none!important}"}</style>
        </noscript>
      </head>
      <body>{children}</body>
    </html>
  );
}
