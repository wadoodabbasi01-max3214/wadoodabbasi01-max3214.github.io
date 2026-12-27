import type { ClientReview, Comparison, WorkItem, YoutubeItem } from "./types";
import SAMPLE_WORK from "./portfolio.json";
import { DEFAULT_SETTINGS, DEMO_STATS, DEMO_YOUTUBE } from "./defaults";

export { DEFAULT_SETTINGS, DEMO_STATS, DEMO_YOUTUBE };

const BASE_WORK: WorkItem[] = [
  {
    id: "w-finance",
    title: "The $1 Portfolio",
    category: "Finance",
    image: "/generated/cover-finance.jpg",
    headline: "$1 → $10K",
    result: "",
    views: "",
    description:
      "A one-dollar experiment turned into a six-figure series. One chrome arrow, one impossible number, zero wasted pixels.",
    alt: "A glowing chrome coin with an upward arrow over a dark green finance backdrop",
    featured: true,
    visible: true,
  },
  {
    id: "w-travel",
    title: "Tokyo Before Sunrise",
    category: "Travel",
    image: "/generated/cover-travel.jpg",
    headline: "Tokyo, 5AM",
    result: "",
    views: "",
    description:
      "Neon reflections and a single silhouette. The thumbnail sells the feeling of having the city to yourself.",
    alt: "A neon Tokyo street reflecting in wet pavement at dawn with a lone silhouette",
    featured: false,
    visible: true,
  },
  {
    id: "w-tech",
    title: "Built in a Suitcase",
    category: "Tech",
    image: "/generated/cover-tech.jpg",
    headline: "A PC. In a suitcase.",
    result: "",
    views: "",
    description:
      "An impossible build, framed as one bright orange dare against a deep navy stage.",
    alt: "A compact computer packed into an open bright orange suitcase on a navy background",
    featured: false,
    visible: true,
  },
  {
    id: "w-story",
    title: "The Last Library",
    category: "Story",
    image: "/generated/cover-story.jpg",
    headline: "The last library",
    result: "",
    views: "",
    description:
      "A floating staircase and a golden portal give a quiet documentary a sense of scale and urgency.",
    alt: "A floating golden staircase rising toward a glowing portal in a dark library",
    featured: false,
    visible: true,
  },
  {
    id: "w-desert",
    title: "36 Hours in Nowhere",
    category: "Travel",
    image: "/generated/cover-desert.jpg",
    headline: "36 hours in nowhere",
    result: "",
    views: "",
    description:
      "A chrome ring in the desert turns a travel diary into a mystery worth opening.",
    alt: "A chrome ring standing in a sunlit desert against an open blue sky",
    featured: false,
    visible: true,
  },
  {
    id: "w-ai",
    title: "AI Made This in 9s",
    category: "Tech",
    image: "/generated/cover-ai.jpg",
    headline: "AI made this in 9s",
    result: "",
    views: "",
    description:
      "A shattered glass profile and one bright core make a familiar AI story feel physical.",
    alt: "A shattered glass profile with a bright glowing core behind it",
    featured: false,
    visible: true,
  },
];

export const DEMO_WORK: WorkItem[] = [...BASE_WORK, ...(SAMPLE_WORK as WorkItem[])];

export const DEMO_COMPARISONS: Comparison[] = [
  {
    id: "c-finance",
    title: "The $1 Portfolio",
    beforeImage: "/generated/cover-finance.jpg",
    afterImage: "/generated/cover-finance.jpg",
    beforeLabel: "Before",
    afterLabel: "After",
    beforeHeadline: "MY $1 PORTFOLIO",
    afterHeadline: "$1 → $10K",
    result: "",
    note: "One promise, one idea, one focal point. The thumbnail finally says what the video feels like.",
    beforeFlat: true,
    visible: true,
  },
  {
    id: "c-tech",
    title: "Built in a Suitcase",
    beforeImage: "/generated/cover-tech.jpg",
    afterImage: "/generated/cover-tech.jpg",
    beforeLabel: "Before",
    afterLabel: "After",
    beforeHeadline: "PC BUILD VLOG #12",
    afterHeadline: "A PC. In a suitcase.",
    result: "",
    note: "Swapped a label for a visual dare. The object does the clicking before the title does.",
    beforeFlat: true,
    visible: true,
  },
];

// Sample client notes shown on the wall. Edit the quotes here.
export const DEMO_REVIEWS: ClientReview[] = [
  { quote: "the first draft beat what i pictured. said yes straight away", name: "Lena", role: "Tech channel", rating: 5 },
  { quote: "he actually watched my videos before making anything. that surprised me the most", name: "Diego", role: "Travel creator", rating: 5 },
  { quote: "fast replies, no drama, and he listens when i say something feels off", name: "Sam", role: "Agency owner", rating: 5 },
  { quote: "my viewers keep commenting on the thumbnails now. never happened before", name: "Tom", role: "Gaming channel", rating: 4 },
  { quote: "every file came back ready to upload. no back and forth, just done", name: "Nadia", role: "Documentary channel", rating: 5 },
  { quote: "two clear ideas to pick from. both felt like my channel", name: "Priya", role: "Education channel", rating: 5 },
  { quote: "he asks better questions than anyone i have worked with", name: "Marcus", role: "Finance creator", rating: 5 },
  { quote: "quiet, quick, and the frame says everything before the title does", name: "Aria", role: "Lifestyle creator", rating: 5 },
];

export function averageRating(reviews: ClientReview[]): number {
  if (!reviews.length) return 0;
  return reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
}

export function averageCtr(items: YoutubeItem[]): number {
  const scored = items.filter((item) => item.visible !== false && item.ctr > 0);
  if (!scored.length) return 0;
  return scored.reduce((sum, item) => sum + item.ctr, 0) / scored.length;
}
