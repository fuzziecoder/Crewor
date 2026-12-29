import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card } from "@/components/ui/primitives";

const ISSUES = [
  { id: "i1", title: "Extra water station near Stage A", owner: "Karthik R.", status: "in_progress" },
];

export default function LeaderIssuesPage() {
  return (
    <AppShell role="team_leader" title="Issues">
      {ISSUES.map((issue) => (
        <Card key={issue.id} variant="paper" className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-medium">{issue.title}</p>
            <Badge tone="lime">{issue.status}</Badge>
          </div>
          <p className="text-xs text-[var(--text-ash)]">Owner: {issue.owner}</p>
        </Card>
      ))}
    </AppShell>
  );
}
