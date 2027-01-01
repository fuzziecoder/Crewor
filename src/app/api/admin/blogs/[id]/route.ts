import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAppSession } from "@/lib/auth/session";
import { deleteCloudinaryImage } from "@/lib/cloudinary/server";
import { createAdminClient } from "@/lib/supabase/admin";

const patchBlogSchema = z.object({
  title: z.string().trim().min(3).max(140).optional(),
  tag: z.string().trim().min(2).max(40).optional(),
  excerpt: z.string().trim().min(10).max(300).optional(),
  body: z.array(z.string().trim().min(1)).min(1).optional(),
  coverImageUrl: z.string().trim().url().nullable().optional(),
  coverImagePublicId: z.string().trim().max(200).nullable().optional(),
  coverAlt: z.string().trim().max(160).nullable().optional(),
  authorName: z.string().trim().min(2).max(80).optional(),
  audience: z.enum(["both", "workers", "agencies"]).optional(),
  cityTag: z.string().trim().max(60).nullable().optional(),
  focusKeyword: z.string().trim().max(80).nullable().optional(),
  seoTitle: z.string().trim().max(70).nullable().optional(),
  metaDescription: z.string().trim().max(180).nullable().optional(),
  canonicalUrl: z
    .string()
    .trim()
    .max(300)
    .nullable()
    .optional()
    .refine(
      (v) => v == null || v === "" || /^https?:\/\//i.test(v),
      "Canonical URL must start with https:// or http://"
    ),
  noindex: z.boolean().optional(),
  published: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAppSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  if (!session.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid blog ID." }, { status: 400 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = patchBlogSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid blog update." },
      { status: 400 }
    );
  }

  try {
    const admin = createAdminClient();
    const { data: existing } = await admin
      .from("blog_posts")
      .select("id, slug, cover_image_public_id")
      .eq("id", id)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json({ error: "Blog post not found." }, { status: 404 });
    }

    const update: Record<string, unknown> = {};
    if (parsed.data.title !== undefined) update.title = parsed.data.title;
    if (parsed.data.tag !== undefined) update.tag = parsed.data.tag;
    if (parsed.data.excerpt !== undefined) update.excerpt = parsed.data.excerpt;
    if (parsed.data.body !== undefined) update.body = parsed.data.body;
    if (parsed.data.coverImageUrl !== undefined) {
      update.cover_image_url = parsed.data.coverImageUrl || null;
    }
    if (parsed.data.coverImagePublicId !== undefined) {
      update.cover_image_public_id = parsed.data.coverImagePublicId || null;
    }
    if (parsed.data.coverAlt !== undefined) update.cover_alt = parsed.data.coverAlt || null;
    if (parsed.data.authorName !== undefined) update.author_name = parsed.data.authorName;
    if (parsed.data.audience !== undefined) update.audience = parsed.data.audience;
    if (parsed.data.cityTag !== undefined) update.city_tag = parsed.data.cityTag || null;
    if (parsed.data.focusKeyword !== undefined) update.focus_keyword = parsed.data.focusKeyword || null;
    if (parsed.data.seoTitle !== undefined) update.seo_title = parsed.data.seoTitle || null;
    if (parsed.data.metaDescription !== undefined) {
      update.meta_description = parsed.data.metaDescription || null;
    }
    if (parsed.data.canonicalUrl !== undefined) {
      update.canonical_url = parsed.data.canonicalUrl || null;
    }
    if (parsed.data.noindex !== undefined) update.noindex = parsed.data.noindex;
    if (parsed.data.published !== undefined) update.published = parsed.data.published;

    const { data: updated, error } = await admin
      .from("blog_posts")
      .update(update)
      .eq("id", id)
      .select("id, slug, title, tag, excerpt, body, cover_image_url, published, published_at, updated_at")
      .single();

    if (error || !updated) {
      const msg =
        error?.code === "42703"
          ? "Run supabase/migrations/202701010002_blog_seo_fields.sql in Supabase SQL Editor first."
          : "Could not update blog post.";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    if (
      parsed.data.coverImagePublicId !== undefined &&
      existing.cover_image_public_id &&
      existing.cover_image_public_id !== parsed.data.coverImagePublicId
    ) {
      await deleteCloudinaryImage(String(existing.cover_image_public_id));
    }

    await admin.from("audit_log").insert({
      actor_id: session.userId,
      entity_type: "blog_post",
      entity_id: updated.id,
      action: "admin_update_blog",
      metadata: { slug: updated.slug, published: updated.published },
    });

    revalidatePath("/welcome");
    revalidatePath("/blog");
    revalidatePath(`/blog/${updated.slug}`);

    return NextResponse.json({ ok: true, blog: updated });
  } catch {
    return NextResponse.json(
      { error: "Could not update blog post right now." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAppSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  if (!session.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid blog ID." }, { status: 400 });
  }

  try {
    const admin = createAdminClient();
    const { data: existing } = await admin
      .from("blog_posts")
      .select("id, slug, cover_image_public_id")
      .eq("id", id)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json({ error: "Blog post not found." }, { status: 404 });
    }

    const { error } = await admin.from("blog_posts").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: "Could not delete blog post." }, { status: 400 });
    }

    await deleteCloudinaryImage(
      existing.cover_image_public_id ? String(existing.cover_image_public_id) : null
    );

    await admin.from("audit_log").insert({
      actor_id: session.userId,
      entity_type: "blog_post",
      entity_id: existing.id,
      action: "admin_delete_blog",
      metadata: { slug: existing.slug },
    });

    revalidatePath("/welcome");
    revalidatePath("/blog");
    revalidatePath(`/blog/${existing.slug}`);

    return NextResponse.json({ ok: true, deletedId: id });
  } catch {
    return NextResponse.json(
      { error: "Could not delete blog post right now." },
      { status: 500 }
    );
  }
}
