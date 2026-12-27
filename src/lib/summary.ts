import type { SiteContent } from "./types";
import { averageCtr, averageRating, DEMO_REVIEWS } from "./fixtures";

export type SiteSummary = {
  done: number;
  rating: number;
  ctr: number;
  views: number;
};

export function getSummary(content: SiteContent): SiteSummary {
  const visibleWork = content.work.filter((item) => item.visible !== false);
  const visibleYoutube = content.youtube.filter((item) => item.visible !== false);
  return {
    done: visibleWork.length,
    rating: averageRating(DEMO_REVIEWS),
    ctr: averageCtr(visibleYoutube),
    views: visibleYoutube.reduce((sum, item) => sum + (item.views || 0), 0),
  };
}
