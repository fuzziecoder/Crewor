export type BlogAudience = "both" | "workers" | "agencies";

export interface LiveBlogPost {
  id: string;
  slug: string;
  title: string;
  date: string;
  updatedDate: string;
  tag: string;
  excerpt: string;
  body: string[];
  readingTimeMinutes: number;
  coverImageUrl: string | null;
  coverAlt: string;
  authorName: string;
  audience: BlogAudience;
  cityTag: string | null;
  focusKeyword: string | null;
  seoTitle: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  noindex: boolean;
  published: boolean;
  publishedAt: string;
  updatedAt: string;
}

export function formatBlogDate(iso: string | null | undefined): string {
  if (!iso) return "Recent";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Recent";
  return d.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

export function calculateReadingTimeMinutes(blocks: string[], excerpt = ""): number {
  const fullText = [excerpt, ...blocks].join(" ").replace(/[#>*_`\[\]()-]/g, " ");
  const words = fullText.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function slugifyBlogTitle(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 100);
}
