"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card, inputClassName } from "@/components/ui/primitives";

interface TaskItem {
  id: string;
  title: string;
  assignee: string;
  due: string;
  status: "todo" | "doing" | "done";
}

export default function AgencyTasksPage() {
  const [title, setTitle] = useState("");
  const [tasks, setTasks] = useState<TaskItem[]>([
    { id: "t1", title: "Verify registration desk badges", assignee: "Team Alpha", due: "4:30 PM", status: "doing" },
    { id: "t2", title: "Distribute dinner coupons", assignee: "Karthik R.", due: "8:00 PM", status: "todo" },
  ]);

  function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (title.trim().length < 2) return;
    setTasks((prev) => [
      { id: String(Date.now()), title: title.trim(), assignee: "Unassigned", due: "Today", status: "todo" },
      ...prev,
    ]);
    setTitle("");
  }

  function cycleStatus(id: string) {
    const order: TaskItem["status"][] = ["todo", "doing", "done"];
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, status: order[(order.indexOf(t.status) + 1) % 3]! } : t
      )
    );
  }

  return (
    <AppShell role="agency" title="Event Tasks & Checklist" subtitle="Workers see assigned tasks in My Shifts.">
      <form onSubmit={addTask} className="flex gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New task..."
          className={inputClassName}
        />
        <Button type="submit">Add</Button>
      </form>

      <div className="space-y-2.5">
        {tasks.map((t) => (
          <Card key={t.id} variant="paper" className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium">{t.title}</p>
              <p className="text-xs text-[var(--text-ash)]">
                {t.assignee} · Due {t.due}
              </p>
            </div>
            <button type="button" onClick={() => cycleStatus(t.id)}>
              <Badge tone={t.status === "done" ? "mint" : t.status === "doing" ? "lime" : "neutral"}>
                {t.status}
              </Badge>
            </button>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}
