import { redirect } from "next/navigation";
import { getAppSession, getHomeRouteForRole } from "@/lib/auth/session";
import { AdminConsoleClient } from "@/components/admin/admin-console-client";

export default async function AdminPage() {
  const session = await getAppSession();

  // Admin is NOT linked anywhere and is strictly server-checked
  if (!session) {
    redirect("/login?next=/admin");
  }
  if (!session.isAdmin) {
    redirect(getHomeRouteForRole(session.role));
  }

  return (
    <AdminConsoleClient
      adminEmail={session.email}
      adminName={session.name || "Admin"}
    />
  );
}
