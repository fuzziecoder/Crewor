import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SplashRedirect } from "@/components/auth/splash-redirect";
import { WelcomeSections1To3 } from "@/components/welcome/welcome-sections-1-3";
import { WelcomeSections4To9 } from "@/components/welcome/welcome-sections-4-9";
import { WelcomeSections10To13 } from "@/components/welcome/welcome-sections-10-13";
import { getAppSession, getHomeRouteForRole } from "@/lib/auth/session";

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

export default async function RootPage({
  searchParams,
}: {
  searchParams: Promise<{ app?: string }>;
}) {
  const session = await getAppSession();

  // Signed-in users go straight to their app home (or onboarding if incomplete)
  if (session) {
    if (!session.onboarded) {
      redirect("/onboarding");
    }
    redirect(getHomeRouteForRole(session.role));
  }

  // Installed PWA launch (start_url: "/?app=1") opens straight into the splash -> login app flow
  const params = await searchParams;
  if (params.app === "1") {
    return <SplashRedirect to="/login" />;
  }

  // Web visitors at "/" get the full Crewor landing page
  return (
    <div className="overflow-x-clip bg-white">
      <WelcomeSections1To3 />
      <WelcomeSections4To9 />
      <WelcomeSections10To13 />
    </div>
  );
}
