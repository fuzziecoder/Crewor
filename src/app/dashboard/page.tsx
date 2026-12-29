import { redirect } from "next/navigation";
import { getAppSession, getHomeRouteForRole } from "@/lib/auth/session";

export default async function DashboardRedirectPage() {
  const session = await getAppSession();
  if (!session) {
    redirect("/signin?next=/dashboard");
  }
  if (!session.onboarded) {
    redirect("/onboarding");
  }
  redirect(getHomeRouteForRole(session.role));
}
