import { DEFAULT_SETTINGS, DEMO_STATS, DEMO_YOUTUBE } from "./defaults";
import { DEMO_COMPARISONS, DEMO_WORK } from "./fixtures";
import { DEFAULT_ACCENT, isHexColor } from "./theme";
import type { SiteContent } from "./types";

export function createSeedContent(): SiteContent {
  return {
    version: 1,
    settings: {
      ...DEFAULT_SETTINGS,
      stats: DEMO_STATS.map((stat) => ({ ...stat })),
      accent: isHexColor(DEFAULT_SETTINGS.accent) ? DEFAULT_SETTINGS.accent : DEFAULT_ACCENT,
    },
    work: DEMO_WORK.map((item) => ({ ...item })),
    comparisons: DEMO_COMPARISONS.map((item) => ({ ...item })),
    youtube: DEMO_YOUTUBE.map((item) => ({ ...item })),
    updatedAt: new Date(0).toISOString(),
  };
}
