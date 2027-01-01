import type { Metadata } from "next";
import { WelcomeSections1To3 } from "@/components/welcome/welcome-sections-1-3";
import { WelcomeSections4To9 } from "@/components/welcome/welcome-sections-4-9";
import { WelcomeSections10To13 } from "@/components/welcome/welcome-sections-10-13";
import { getPublishedBlogPosts } from "@/lib/blog/db";

// Cache public landing page for 5 minutes to protect Supabase Free Tier quota;
// admin blog updates call revalidatePath("/welcome") for instant freshness.
export const revalidate = 300;

export const metadata: Metadata = {
  title: "Crewor — Event crews, without the WhatsApp chaos",
  description:
    "Mobile-first event staffing platform in India. Agencies post verified shifts, crews apply free in one tap, check in with QR, and track pay clearly.",
  openGraph: {
    title: "Crewor — Event crews, without the WhatsApp chaos",
    description:
      "Verified event staffing for workers and agencies. Free to apply, private event groups, QR attendance, and transparent pay tracking.",
    type: "website",
  },
};

export default async function WelcomePage() {
  const blogPosts = await getPublishedBlogPosts(3);

  return (
    <div className="bg-crewor-app overflow-x-clip">
      <WelcomeSections1To3 />
      <WelcomeSections4To9 />
      <WelcomeSections10To13 blogPosts={blogPosts} />
    </div>
  );
}
