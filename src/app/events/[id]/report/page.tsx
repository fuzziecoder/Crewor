"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card, EmptyState, Field, inputClassName } from "@/components/ui/primitives";
import { useLiveEvents } from "@/lib/hooks/use-live-events";

interface IssueItem {
  id: string;
  title: string;
  owner: string;
  status: "open" | "in_progress" | "resolved";
  history: string[];
}

export default function ReportIssuePage() {
  const params = useParams<{ id: string }>();
  const { events } = useLiveEvents();
  const event = events.find((e) => e.id === params.id);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [issues, setIssues] = useState<IssueItem[]>([]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (title.trim().length < 3 || description.trim().length < 5) return;
    setIssues((prev) => [
      {
        id: String(Date.now()),
        title: title.trim(),
        owner: event?.teamLeader ?? "Agency Team Leader",
        status: "open",
        history: ["Opened by You"],
      },
      ...prev,
    ]);
    setTitle("");
    setDescription("");
  }

  return (
    <AppShell title="Report issue" subtitle={event?.title ?? "Event issue report"}>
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
        {issues.length === 0 ? (
          <EmptyState
            title="No issues reported"
            description="Issues submitted for this event will appear here with status and owner tracking."
          />
        ) : (
          issues.map((issue) => (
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
          ))
        )}
      </div>
    </AppShell>
  );
}
