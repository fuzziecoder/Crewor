import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAppSession } from "@/lib/auth/session";
import { slugifyBlogTitle } from "@/lib/blog/db";
import { createAdminClient } from "@/lib/supabase/admin";
import { containsAadhaarLikeNumber } from "@/lib/validation/auth";

const createBlogSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(140)
    .refine((v) => !containsAadhaarLikeNumber(v), "Aadhaar numbers are not allowed"),
  slug: z.string().trim().max(120).optional().default(""),
  tag: z.string().trim().min(2).max(40).default("Updates"),
  excerpt: z
    .string()
    .trim()
    .min(10, "Excerpt must be at least 10 characters")
    .max(300),
  body: z
    .array(z.string().trim().min(1))
    .min(1, "Add at least one paragraph"),
  coverImageUrl: z.string().trim().url().nullable().optional(),
  coverImagePublicId: z.string().trim().max(200).nullable().optional(),
  coverAlt: z.string().trim().max(160).optional().default(""),
  authorName: z.string().trim().min(2).max(80).optional().default("Crewor Editorial Team"),
  audience: z.enum(["both", "workers", "agencies"]).optional().default("both"),
  cityTag: z.string().trim().max(60).optional().default(""),
  focusKeyword: z.string().trim().max(80).optional().default(""),
  seoTitle: z.string().trim().max(70).optional().default(""),
  metaDescription: z.string().trim().max(180).optional().default(""),
  canonicalUrl: z
    .string()
    .trim()
    .max(300)
    .optional()
    .default("")
    .refine((v) => v === "" || /^https?:\/\//i.test(v), "Canonical URL must start with https:// or http://"),
  noindex: z.boolean().optional().default(false),
  published: z.boolean().default(true),
});

export async function POST(request: Request) {
  const session = await getAppSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  if (!session.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = createBlogSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check blog post fields." },
      { status: 400 }
    );
  }

  const slug = slugifyBlogTitle(parsed.data.slug || parsed.data.title);
  if (slug.length < 3) {
    return NextResponse.json(
      { error: "Provide a valid title or URL slug (at least 3 characters)." },
      { status: 400 }
    );
  }

  try {
    const admin = createAdminClient();
    const { data: created, error } = await admin
      .from("blog_posts")
      .insert({
        slug,
        title: parsed.data.title,
        tag: parsed.data.tag,
        excerpt: parsed.data.excerpt,
        body: parsed.data.body,
        cover_image_url: parsed.data.coverImageUrl || null,
        cover_image_public_id: parsed.data.coverImagePublicId || null,
        cover_alt: parsed.data.coverAlt || null,
        author_name: parsed.data.authorName || "Crewor Editorial Team",
        audience: parsed.data.audience,
        city_tag: parsed.data.cityTag || null,
        focus_keyword: parsed.data.focusKeyword || null,
        seo_title: parsed.data.seoTitle || null,
        meta_description: parsed.data.metaDescription || null,
        canonical_url: parsed.data.canonicalUrl || null,
        noindex: parsed.data.noindex,
        published: parsed.data.published,
        published_at: new Date().toISOString(),
        author_id: session.userId,
      })
      .select("id, slug, title, tag, excerpt, body, cover_image_url, cover_alt, author_name, audience, city_tag, focus_keyword, seo_title, meta_description, canonical_url, noindex, published, published_at, updated_at")
      .single();

    if (error || !created) {
      const msg =
        error?.code === "23505"
          ? "A blog post with this slug already exists."
          : error?.code === "42703"
          ? "Run supabase/migrations/202701010002_blog_seo_fields.sql in Supabase SQL Editor first."
          : "Could not save blog post. Make sure the blog migrations have been run.";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    await admin.from("audit_log").insert({
      actor_id: session.userId,
      entity_type: "blog_post",
      entity_id: created.id,
      action: "admin_create_blog",
      metadata: { slug: created.slug, published: created.published, audience: created.audience },
    });

    revalidatePath("/welcome");
    revalidatePath("/blog");
    revalidatePath(`/blog/${created.slug}`);

    return NextResponse.json(
      {
        ok: true,
        blog: {
          id: String(created.id),
          slug: String(created.slug),
          title: String(created.title),
          tag: String(created.tag),
          excerpt: String(created.excerpt),
          body: Array.isArray(created.body) ? created.body : [],
          coverImageUrl: created.cover_image_url ? String(created.cover_image_url) : null,
          published: Boolean(created.published),
          publishedAt: String(created.published_at),
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not publish blog post right now." },
      { status: 500 }
    );
  }
}
