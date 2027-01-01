import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getPublishedBlogPosts } from "@/lib/blog/db";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Crewor Blog — Event Staffing Guides & Updates",
  description:
    "Practical playbooks for verified event staffing, crew safety, QR attendance, and event-day operations across India.",
};

export default async function BlogIndexPage() {
  const posts = await getPublishedBlogPosts(30);

  return (
    <main className="bg-crewor-app min-h-dvh px-4 py-8 text-[var(--text-ink)] lg:px-8">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="flex items-center justify-between">
          <Link href="/welcome">
            <Image src="/brand/crewor-wordmark-dark.svg" alt="Crewor" width={128} height={26} />
          </Link>
          <Link
            href="/login"
            className="rounded-full bg-[var(--surface-obsidian)] px-5 py-2 text-xs font-medium text-white transition hover:opacity-90"
          >
            Open app
          </Link>
        </header>

        <div className="bg-crewor-aurora rounded-[28px] border border-white/70 p-7 sm:p-9">
          <p className="font-mono text-[11px] tracking-[0.2em] text-[var(--text-ink)]/65 uppercase">
            Crewor Blog
          </p>
          <h1 className="font-display mt-2 text-3xl font-medium sm:text-4xl">
            Guides &amp; updates
          </h1>
          <p className="mt-2 max-w-xl text-sm text-[var(--text-ink)]/75">
            Practical playbooks for verified event staffing, crew safety, and smooth event-day operations.
          </p>
        </div>

        {posts.length === 0 ? (
          <div className="rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-10 text-center text-sm text-[var(--text-ash)]">
            No blog posts published yet. Publish your first guide from the Admin Console.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {posts.map((post) => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="group flex flex-col overflow-hidden rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] transition hover:border-[var(--surface-obsidian)]"
              >
                {post.coverImageUrl ? (
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[var(--surface-bone)]">
                    <Image
                      src={post.coverImageUrl}
                      alt={post.coverAlt || post.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 340px"
                      className="object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                ) : null}
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div className="space-y-2">
                    <p className="font-mono text-[10px] tracking-widest text-[var(--text-ash)] uppercase">
                      {post.date} · {post.tag} · {post.readingTimeMinutes} min read
                    </p>
                    <h2 className="font-display text-lg font-medium">{post.title}</h2>
                    <p className="text-xs leading-relaxed text-[var(--text-ash)]">{post.excerpt}</p>
                  </div>
                  <div className="mt-5 flex items-center justify-between text-xs">
                    <span className="font-semibold">Read →</span>
                    {post.cityTag ? (
                      <span className="rounded-full bg-[var(--surface-canvas)] px-2 py-0.5 text-[10px] text-[var(--text-ash)]">
                        {post.cityTag}
                      </span>
                    ) : null}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
