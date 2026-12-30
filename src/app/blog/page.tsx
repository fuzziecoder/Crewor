import Image from "next/image";
import Link from "next/link";
import { BLOG_POSTS } from "@/lib/blog/posts";

export default function BlogIndexPage() {
  return (
    <main className="min-h-dvh bg-white px-4 py-8 text-[#0A0A0A] lg:px-8">
      <div className="mx-auto max-w-5xl space-y-10">
        <header className="flex items-center justify-between">
          <Link href="/welcome">
            <Image src="/brand/crewor-wordmark-dark.svg" alt="Crewor" width={128} height={26} />
          </Link>
          <Link
            href="/login"
            className="rounded-full bg-[#A3EA75] px-4 py-2 text-xs font-semibold text-[#0A0A0A]"
          >
            Open app
          </Link>
        </header>

        <div className="space-y-2">
          <p className="font-mono text-[11px] tracking-[0.2em] text-[#0A0A0A]/55 uppercase">
            Crewor Blog
          </p>
          <h1 className="font-display text-4xl font-medium">Guides &amp; updates</h1>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {BLOG_POSTS.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="flex flex-col justify-between rounded-[24px] border border-[#0A0A0A]/10 bg-[#F5F6F7] p-6 transition hover:border-[#0A0A0A]"
            >
              <div className="space-y-2">
                <p className="font-mono text-[10px] tracking-widest text-[#0A0A0A]/55 uppercase">
                  {post.date} · {post.tag}
                </p>
                <h2 className="font-display text-lg font-medium">{post.title}</h2>
                <p className="text-xs leading-relaxed text-[#0A0A0A]/70">{post.excerpt}</p>
              </div>
              <span className="mt-5 text-xs font-semibold">Read →</span>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
