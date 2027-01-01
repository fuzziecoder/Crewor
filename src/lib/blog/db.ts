import { createClient } from "@/lib/supabase/server";
import {
  calculateReadingTimeMinutes,
  formatBlogDate,
  slugifyBlogTitle,
  type BlogAudience,
  type LiveBlogPost,
} from "@/lib/blog/utils";

export {
  calculateReadingTimeMinutes,
  formatBlogDate,
  slugifyBlogTitle,
  type BlogAudience,
  type LiveBlogPost,
};

const BLOG_SELECT_FULL =
  "id, slug, title, tag, excerpt, body, cover_image_url, cover_alt, author_name, audience, city_tag, focus_keyword, seo_title, meta_description, canonical_url, noindex, published, published_at, updated_at";

const BLOG_SELECT_BASIC =
  "id, slug, title, tag, excerpt, body, cover_image_url, published, published_at, updated_at";

function mapRow(row: Record<string, unknown>): LiveBlogPost {
  const body = Array.isArray(row.body) ? (row.body as string[]) : [];
  const excerpt = String(row.excerpt || "");
  const publishedAt = String(row.published_at || new Date().toISOString());
  const updatedAt = String(row.updated_at || publishedAt);
  const rawAud = String(row.audience || "both");
  const audience: BlogAudience =
    rawAud === "workers" || rawAud === "agencies" ? rawAud : "both";

  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    tag: String(row.tag || "Updates"),
    excerpt,
    body,
    readingTimeMinutes: calculateReadingTimeMinutes(body, excerpt),
    coverImageUrl: row.cover_image_url ? String(row.cover_image_url) : null,
    coverAlt: row.cover_alt ? String(row.cover_alt) : String(row.title || "Crewor blog cover"),
    authorName: row.author_name ? String(row.author_name) : "Crewor Editorial Team",
    audience,
    cityTag: row.city_tag ? String(row.city_tag) : null,
    focusKeyword: row.focus_keyword ? String(row.focus_keyword) : null,
    seoTitle: row.seo_title ? String(row.seo_title) : null,
    metaDescription: row.meta_description ? String(row.meta_description) : null,
    canonicalUrl: row.canonical_url ? String(row.canonical_url) : null,
    noindex: Boolean(row.noindex),
    published: Boolean(row.published),
    publishedAt,
    updatedAt,
    date: formatBlogDate(publishedAt),
    updatedDate: formatBlogDate(updatedAt),
  };
}

/**
 * Fetches published blog posts from Supabase `public.blog_posts` (cached by route ISR).
 * Falls back cleanly if the optional SEO migration columns haven't been run yet.
 */
export async function getPublishedBlogPosts(limit = 12): Promise<LiveBlogPost[]> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return [];
  }

  try {
    const supabase = await createClient();
    const safeLimit = Math.min(Math.max(limit, 1), 50);

    const fullRes = await supabase
      .from("blog_posts")
      .select(BLOG_SELECT_FULL)
      .eq("published", true)
      .order("published_at", { ascending: false })
      .limit(safeLimit);

    if (!fullRes.error && fullRes.data) {
      return fullRes.data.map((r) => mapRow(r as unknown as Record<string, unknown>));
    }

    const fallbackRes = await supabase
      .from("blog_posts")
      .select(BLOG_SELECT_BASIC)
      .eq("published", true)
      .order("published_at", { ascending: false })
      .limit(safeLimit);

    if (fallbackRes.error || !fallbackRes.data) return [];
    return fallbackRes.data.map((r) => mapRow(r as unknown as Record<string, unknown>));
  } catch {
    return [];
  }
}

export async function getPublishedBlogPostBySlug(slug: string): Promise<LiveBlogPost | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return null;
  }

  try {
    const supabase = await createClient();

    const fullRes = await supabase
      .from("blog_posts")
      .select(BLOG_SELECT_FULL)
      .eq("slug", slug)
      .eq("published", true)
      .maybeSingle();

    if (!fullRes.error && fullRes.data) {
      return mapRow(fullRes.data as unknown as Record<string, unknown>);
    }

    const fallbackRes = await supabase
      .from("blog_posts")
      .select(BLOG_SELECT_BASIC)
      .eq("slug", slug)
      .eq("published", true)
      .maybeSingle();

    if (fallbackRes.error || !fallbackRes.data) return null;
    return mapRow(fallbackRes.data as unknown as Record<string, unknown>);
  } catch {
    return null;
  }
}

/**
 * Automatically returns up to 3 related published posts prioritizing the same tag.
 */
export async function getRelatedBlogPosts(
  currentSlug: string,
  tag: string,
  limit = 3
): Promise<LiveBlogPost[]> {
  const all = await getPublishedBlogPosts(12);
  const others = all.filter((p) => p.slug !== currentSlug && !p.noindex);
  const sameTag = others.filter((p) => p.tag.toLowerCase() === tag.toLowerCase());
  const differentTag = others.filter((p) => p.tag.toLowerCase() !== tag.toLowerCase());
  return [...sameTag, ...differentTag].slice(0, limit);
}
