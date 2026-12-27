import type { Metadata } from "next";
import LandingPage from "@/components/site/LandingPage";
import { readContent } from "@/lib/store";
import { enrichYoutubeItems } from "@/lib/youtube-resolve";

export const dynamic = "force-dynamic";

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = await searchParams;
  const requested = typeof params.case === "string" ? params.case : "";
  if (!requested) return {};
  const content = await readContent();
  const item = content.work.find((work) => work.id === requested && work.visible);
  if (!item) return {};
  const title = `${item.title} — ${content.settings.siteName}`;
  const description =
    item.description || `${item.category} thumbnail${item.result ? ` · ${item.result}` : ""} by ${content.settings.siteName}.`;
  const alt = item.alt || `${item.title} thumbnail`;
  const images = [{ url: item.image, alt }];
  return {
    title,
    description,
    openGraph: { title, description, type: "article", images },
    twitter: { card: "summary_large_image", title, description, images: [item.image] },
  };
}

export default async function HomePage() {
  const content = await readContent();
  let youtube = content.youtube;
  try {
    youtube = await enrichYoutubeItems(content.youtube);
  } catch {
    youtube = content.youtube;
  }
  return <LandingPage content={{ ...content, youtube }} />;
}
