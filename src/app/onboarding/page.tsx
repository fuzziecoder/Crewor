import { redirect } from "next/navigation";
import { Suspense } from "react";
import { OnboardingClient } from "@/components/auth/onboarding-client";
import { getAppSession, getHomeRouteForRole } from "@/lib/auth/session";

export default async function OnboardingPage() {
  const session = await getAppSession();
  if (!session) {
    redirect("/signin?next=/onboarding");
  }
  if (session.onboarded) {
    redirect(getHomeRouteForRole(session.role));
  }

  return (
    <Suspense fallback={<main className="bg-crewor-app min-h-dvh" />}>
      <OnboardingClient
        initialName={session.name ?? ""}
        initialCity={session.city ?? ""}
        initialDob={session.dob ?? ""}
        initialRole={session.role === "agency" ? "agency" : "worker"}
      />
    </Suspense>
  );
}
