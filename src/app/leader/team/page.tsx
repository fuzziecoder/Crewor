import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card } from "@/components/ui/primitives";

const TEAM = [
  { id: "c1", name: "Meera Krishnan", role: "Banquet Service Crew", status: "Pending" },
  { id: "c2", name: "Arjun Nair", role: "Banquet Service Crew", status: "Checked in" },
];

export default function TeamLeaderPage() {
  return (
    <AppShell role="team_leader" title="My Team" subtitle="Grand South Indian Wedding Catering">
      {TEAM.map((m) => (
        <Card key={m.id} variant="paper" className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">{m.name}</p>
            <p className="text-xs text-[var(--text-ash)]">{m.role}</p>
          </div>
          <Badge tone={m.status === "Checked in" ? "mint" : "neutral"}>{m.status}</Badge>
        </Card>
      ))}
    </AppShell>
  );
}
