"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card, Field, inputClassName } from "@/components/ui/primitives";
import { DEMO_EVENTS } from "@/lib/data/demo-data";

interface IssueItem {
  id: string;
  title: string;
  owner: string;
  status: "open" | "in_progress" | "resolved";
  history: string[];
}

export default function ReportIssuePage() {
  const params = useParams<{ id: string }>();
  const event = DEMO_EVENTS.find((e) => e.id === params.id) ?? DEMO_EVENTS[0]!;
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [issues, setIssues] = useState<IssueItem[]>([
    {
      id: "iss-1",
      title: "Extra water station needed near Stage A",
      owner: event.teamLeader,
      status: "in_progress",
      history: ["Opened by crew", "Assigned to " + event.teamLeader, "Marked in progress"],
    },
  ]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (title.trim().length < 3 || description.trim().length < 5) return;
    setIssues((prev) => [
      {
        id: String(Date.now()),
        title: title.trim(),
        owner: event.teamLeader,
        status: "open",
        history: ["Opened by You", "Assigned to " + event.teamLeader],
      },
      ...prev,
    ]);
    setTitle("");
    setDescription("");
  }

  return (
    <AppShell title="Report issue" subtitle={event.title}>
      <Card variant="paper">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <Field label="Issue title">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Gate scanner battery low"
              className={inputClassName}
              required
            />
          </Field>
          <Field label="Details" hint="Evidence photos upload to a private bucket with signed URLs.">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what happened and where..."
              rows={3}
              className={inputClassName}
              required
            />
          </Field>
          <Button type="submit" fullWidth>
            Submit issue report
          </Button>
        </form>
      </Card>

      <div className="space-y-2">
        <p className="text-xs font-medium text-[var(--text-ash)]">Issue history</p>
        {issues.map((issue) => (
          <Card key={issue.id} variant="glass" className="space-y-1.5 text-xs">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-medium text-[var(--text-ink)]">{issue.title}</p>
              <Badge tone={issue.status === "resolved" ? "mint" : "lime"}>{issue.status}</Badge>
            </div>
            <p className="text-[var(--text-ash)]">Owner: {issue.owner}</p>
            <ul className="list-disc pl-4 text-[var(--text-ash)]">
              {issue.history.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}
