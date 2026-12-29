import { redirect } from "next/navigation";
import { ProfileClient } from "@/components/profile/profile-client";
import { getAppSession } from "@/lib/auth/session";

export default async function ProfilePage() {
  const session = await getAppSession();
  if (!session) redirect("/login?next=/profile");
  return <ProfileClient session={session} />;
}
