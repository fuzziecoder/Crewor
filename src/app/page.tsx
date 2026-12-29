import { redirect } from "next/navigation";
import { SplashRedirect } from "@/components/auth/splash-redirect";
import { getAppSession, getHomeRouteForRole } from "@/lib/auth/session";

export default async function EntryPage() {
  const session = await getAppSession();

  if (session) {
    if (!session.onboarded) {
      redirect("/onboarding");
    }
    redirect(getHomeRouteForRole(session.role));
  }

  return <SplashRedirect to="/login" />;
}
