import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BLOG_POSTS } from "@/lib/blog/posts";

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  if (!post) notFound();

  return (
    <main className="min-h-dvh bg-white px-4 py-8 text-[#0A0A0A] lg:px-8">
      <article className="mx-auto max-w-2xl space-y-8">
        <header className="flex items-center justify-between">
          <Link href="/blog" className="text-xs font-medium underline underline-offset-4">
            ← All posts
          </Link>
          <Image src="/brand/crewor-wordmark-dark.svg" alt="Crewor" width={116} height={24} />
        </header>

        <div className="space-y-3">
          <p className="font-mono text-[11px] tracking-[0.2em] text-[#0A0A0A]/55 uppercase">
            {post.date} · {post.tag}
          </p>
          <h1 className="font-display text-3xl font-medium leading-tight sm:text-4xl">
            {post.title}
          </h1>
          <p className="text-sm text-[#0A0A0A]/65">{post.excerpt}</p>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-[#0A0A0A]/85">
          {post.body.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>

        <div className="rounded-[24px] bg-[#0A0A0A] p-6 text-white">
          <p className="font-display text-xl font-medium">Ready to find your crew?</p>
          <Link
            href="/login"
            className="mt-4 inline-flex rounded-full bg-[#A3EA75] px-5 py-2.5 text-xs font-semibold text-[#0A0A0A]"
          >
            Open Crewor →
          </Link>
        </div>
      </article>
    </main>
  );
}
