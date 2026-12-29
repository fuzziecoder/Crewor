"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card, inputClassName } from "@/components/ui/primitives";
import { DEMO_EVENTS } from "@/lib/data/demo-data";

interface GroupMessage {
  id: string;
  sender: string;
  body: string;
  isAnnouncement?: boolean;
  time: string;
}

export default function EventGroupPage() {
  const params = useParams<{ id: string }>();
  const event = DEMO_EVENTS.find((e) => e.id === params.id) ?? DEMO_EVENTS[0]!;
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<GroupMessage[]>([
    {
      id: "m1",
      sender: event.teamLeader,
      body: `Reporting gate is Ballroom B entrance at ${event.venue}. Dress code: ${event.dressCode}.`,
      isAnnouncement: true,
      time: "Today, 10:15 AM",
    },
    {
      id: "m2",
      sender: "Crewor System",
      body: "Only confirmed crew, assigned team leaders, and agency staff can view this private group (enforced by Postgres RLS).",
      time: "Today, 10:16 AM",
    },
  ]);

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    setMessages((prev) => [
      ...prev,
      { id: String(Date.now()), sender: "You", body: draft.trim(), time: "Just now" },
    ]);
    setDraft("");
  }

  return (
    <AppShell
      title="Private event group"
      subtitle={`${event.title} · Leader: ${event.teamLeader}`}
    >
      <Card variant="dark" className="space-y-1 text-xs">
        <p className="font-medium">Shift briefing</p>
        <p className="opacity-80">{event.dateLabel} · {event.shiftLabel}</p>
        <a
          href={event.mapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex pt-1 font-medium text-[var(--accent-volt)] underline"
        >
          Open venue map →
        </a>
      </Card>

      <div className="flex flex-col gap-2">
        {messages.map((m) => (
          <Card key={m.id} variant={m.isAnnouncement ? "glass" : "paper"} className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium">{m.sender}</span>
              {m.isAnnouncement ? <Badge tone="lime">Announcement</Badge> : null}
            </div>
            <p className="text-sm text-[var(--text-ink)]">{m.body}</p>
            <p className="text-[11px] text-[var(--text-ash)]">{m.time}</p>
          </Card>
        ))}
      </div>

      <form onSubmit={handleSend} className="mt-2 flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Message your crew group..."
          className={`${inputClassName} rounded-full`}
        />
        <Button type="submit">Send</Button>
      </form>
    </AppShell>
  );
}
