import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublishedBlogPostBySlug, getRelatedBlogPosts } from "@/lib/blog/db";
import { BlogMarkdown } from "@/lib/blog/markdown";

export const revalidate = 300;

function getSiteOrigin(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    "https://crewor.in";
  return raw.replace(/\/+$/, "");
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedBlogPostBySlug(slug);
  if (!post) {
    return { title: "Post not found | Crewor Blog" };
  }

  const origin = getSiteOrigin();
  const title = post.seoTitle?.trim() || post.title;
  const description = post.metaDescription?.trim() || post.excerpt;
  const canonical = post.canonicalUrl?.trim() || `${origin}/blog/${post.slug}`;

  return {
    title,
    description,
    alternates: { canonical },
    robots: post.noindex
      ? { index: false, follow: true }
      : { index: true, follow: true },
    openGraph: {
      type: "article",
      title,
      description,
      url: canonical,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: [post.authorName],
      images: post.coverImageUrl ? [{ url: post.coverImageUrl, alt: post.coverAlt || post.title }] : undefined,
    },
    twitter: {
      card: post.coverImageUrl ? "summary_large_image" : "summary",
      title,
      description,
      images: post.coverImageUrl ? [post.coverImageUrl] : undefined,
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPublishedBlogPostBySlug(slug);
  if (!post) notFound();

  const related = await getRelatedBlogPosts(post.slug, post.tag, 3);
  const origin = getSiteOrigin();
  const canonical = post.canonicalUrl?.trim() || `${origin}/blog/${post.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.seoTitle?.trim() || post.title,
    description: post.metaDescription?.trim() || post.excerpt,
    image: post.coverImageUrl ? [post.coverImageUrl] : undefined,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    author: {
      "@type": "Person",
      name: post.authorName,
    },
    publisher: {
      "@type": "Organization",
      name: "Crewor",
      url: origin,
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonical,
    },
  };

  // Smart CTA tailored by audience + optional city tag
  const cityLabel = post.cityTag ? ` in ${post.cityTag}` : "";
  const ctaConfig =
    post.audience === "workers"
      ? {
          heading: `Looking for verified event shifts${cityLabel}?`,
          sub: "Browse live event roles and apply free in one tap.",
          primaryHref: post.cityTag
            ? `/events?city=${encodeURIComponent(post.cityTag)}`
            : "/events",
          primaryLabel: "Browse live events →",
        }
      : post.audience === "agencies"
      ? {
          heading: `Hiring reliable event crew${cityLabel}?`,
          sub: "Post verified shifts, screen profile cards, and manage QR check-ins.",
          primaryHref: "/agency",
          primaryLabel: "Open Agency Workspace →",
        }
      : {
          heading: `Ready to find your crew${cityLabel}?`,
          sub: "Free for workers. Verified agencies only.",
          primaryHref: "/signup",
          primaryLabel: "Open Crewor →",
        };

  const showUpdated = post.updatedDate && post.updatedDate !== post.date;

  return (
    <main className="bg-crewor-app min-h-dvh px-4 py-8 text-[var(--text-ink)] lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <article className="mx-auto max-w-2xl space-y-7">
        <header className="flex items-center justify-between">
          <Link href="/blog" className="text-xs font-medium underline underline-offset-4">
            ← All posts
          </Link>
          <Image src="/brand/crewor-wordmark-dark.svg" alt="Crewor" width={116} height={24} />
        </header>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] tracking-[0.16em] text-[var(--text-ash)] uppercase">
            <span>{post.date}</span>
            <span>·</span>
            <span>{post.tag}</span>
            <span>·</span>
            <span>{post.readingTimeMinutes} min read</span>
            {post.cityTag ? (
              <>
                <span>·</span>
                <span>{post.cityTag}</span>
              </>
            ) : null}
          </div>

          <h1 className="font-display text-3xl font-medium leading-tight sm:text-4xl">
            {post.title}
          </h1>
          <p className="text-sm text-[var(--text-ash)]">{post.excerpt}</p>

          {/* Author & Freshness Byline (E-E-A-T) */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs text-[var(--text-ash)]">
            <span>
              By <strong className="font-medium text-[var(--text-ink)]">{post.authorName}</strong>
            </span>
            {showUpdated ? <span>· Updated {post.updatedDate}</span> : null}
            {post.audience !== "both" ? (
              <span className="rounded-full bg-[var(--accent-mint-soft)] px-2 py-0.5 text-[10px] font-semibold text-[#14532d] capitalize">
                For {post.audience}
              </span>
            ) : null}
          </div>
        </div>

        {post.coverImageUrl ? (
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-bone)]">
            <Image
              src={post.coverImageUrl}
              alt={post.coverAlt || post.title}
              fill
              sizes="(max-width: 768px) 100vw, 680px"
              priority
              className="object-cover"
            />
          </div>
        ) : null}

        <div className="rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-6 sm:p-8">
          <BlogMarkdown blocks={post.body} />
        </div>

        {/* Smart Audience / City CTA */}
        <div className="rounded-[24px] bg-[var(--surface-obsidian)] p-6 text-white">
          <p className="font-display text-xl font-medium">{ctaConfig.heading}</p>
          <p className="mt-1 text-xs text-white/70">{ctaConfig.sub}</p>
          <Link
            href={ctaConfig.primaryHref}
            className="mt-4 inline-flex rounded-full bg-[var(--accent-volt)] px-5 py-2.5 text-xs font-semibold text-[var(--surface-obsidian)]"
          >
            {ctaConfig.primaryLabel}
          </Link>
        </div>

        {/* Automated Related Posts Cluster */}
        {related.length > 0 ? (
          <section className="space-y-3 pt-2">
            <h2 className="font-display text-lg font-medium">Related guides</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {related.map((item) => (
                <Link
                  key={item.slug}
                  href={`/blog/${item.slug}`}
                  className="flex flex-col justify-between rounded-[20px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-4 transition hover:border-[var(--surface-obsidian)]"
                >
                  <div className="space-y-1.5">
                    <p className="font-mono text-[10px] tracking-wider text-[var(--text-ash)] uppercase">
                      {item.tag} · {item.readingTimeMinutes} min
                    </p>
                    <p className="font-display text-sm font-medium leading-snug">{item.title}</p>
                  </div>
                  <span className="mt-3 text-xs font-medium">Read →</span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </article>
    </main>
  );
}
