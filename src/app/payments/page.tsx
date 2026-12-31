import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { getAppSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function PaymentsPage() {
  const session = await getAppSession();
  if (!session) redirect("/login?next=/payments");

  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("payments")
    .select("id, amount_inr, status, due_date, events(title), positions(title)")
    .eq("worker_id", session.userId)
    .order("created_at", { ascending: false });

  const payments = rows ?? [];

  return (
    <AppShell
      role={session.role}
      title="Payments"
      subtitle="Track agreed pay and payout status (record tracking only)."
    >
      {payments.length === 0 ? (
        <EmptyState
          title="No payment records yet"
          description="Once an agency confirms your shift and logs an agreed amount, your payment status will appear here."
          action={
            <Link
              href="/schedule"
              className="inline-flex items-center justify-center rounded-full bg-[var(--surface-obsidian)] px-4 py-2 text-xs font-medium text-white"
            >
              View My Shifts
            </Link>
          }
        />
      ) : (
        payments.map((p) => {
          const evt = Array.isArray(p.events) ? p.events[0] : (p.events as { title?: string } | null);
          const pos = Array.isArray(p.positions) ? p.positions[0] : (p.positions as { title?: string } | null);
          return (
            <Card key={p.id} variant="paper" className="flex items-center justify-between gap-2">
              <div>
                <p className="font-display text-sm font-medium">{evt?.title || "Event"}</p>
                <p className="text-xs text-[var(--text-ash)]">
                  {pos?.title || "Crew"} · ₹{p.amount_inr}
                  {p.due_date ? ` · Due ${p.due_date}` : ""}
                </p>
              </div>
              <Badge tone={p.status === "paid" ? "mint" : p.status === "disputed" ? "pink" : "lime"}>
                {p.status}
              </Badge>
            </Card>
          );
        })
      )}
    </AppShell>
  );
}
