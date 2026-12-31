import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card } from "@/components/ui/primitives";

const RECORDS = [
  { id: "p1", worker: "Meera Krishnan", role: "Banquet Crew", amount: 1200, status: "processing", ref: "REF-1042" },
  { id: "p2", worker: "Arjun Nair", role: "Registration", amount: 1500, status: "paid", ref: "REF-1039" },
  { id: "p3", worker: "Riya Menon", role: "Usher", amount: 900, status: "pending", ref: "—" },
];

export default function AgencyPaymentsPage() {
  return (
    <AppShell
      role="agency"
      title="Payment Records"
      subtitle="Tracking only — no payment gateway or money transfers enabled pending legal review."
    >
      {RECORDS.map((r) => (
        <Card key={r.id} variant="paper" className="flex items-center justify-between gap-2">
          <div>
            <p className="font-display text-sm font-medium">{r.worker}</p>
            <p className="text-xs text-[var(--text-ash)]">
              {r.role} · Ref: {r.ref}
            </p>
          </div>
          <div className="text-right">
            <p className="font-display text-base font-medium">₹{r.amount.toLocaleString("en-IN")}</p>
            <Badge tone={r.status === "paid" ? "mint" : r.status === "processing" ? "lime" : "neutral"}>
              {r.status}
            </Badge>
          </div>
        </Card>
      ))}
    </AppShell>
  );
}
