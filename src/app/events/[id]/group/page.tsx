"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card, EmptyState, ErrorState, inputClassName } from "@/components/ui/primitives";
import { createClient } from "@/lib/supabase/client";

interface GroupMessage {
  id: string;
  senderId: string;
  senderName: string;
  body: string;
  isAnnouncement: boolean;
  createdAt: string;
}

interface GroupEventInfo {
  id: string;
  title: string;
  city: string;
  venue: string;
  mapUrl: string | null;
  dressCode: string | null;
  shiftLabel: string | null;
}

export default function EventGroupPage() {
  const params = useParams<{ id: string }>();
  const eventId = params.id;

  const [event, setEvent] = useState<GroupEventInfo | null>(null);
  const [channelId, setChannelId] = useState<string | null>(null);
  const [isStaff, setIsStaff] = useState(false);
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [draft, setDraft] = useState("");
  const [asAnnouncement, setAsAnnouncement] = useState(false);
  const [sending, setSending] = useState(false);

  const loadGroup = useCallback(async () => {
    try {
      const res = await fetch(`/api/events/${encodeURIComponent(eventId)}/messages`, {
        cache: "no-store",
      });
      const data = (await res.json()) as {
        event?: GroupEventInfo;
        channelId?: string;
        isStaff?: boolean;
        messages?: GroupMessage[];
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Could not open event group.");
        return;
      }
      setEvent(data.event ?? null);
      setChannelId(data.channelId ?? null);
      setIsStaff(Boolean(data.isStaff));
      setMessages(data.messages ?? []);
      setError(null);
    } catch {
      setError("Network error while loading chat.");
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    void loadGroup();
    const onFocus = () => void loadGroup();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [loadGroup]);

  useEffect(() => {
    if (!channelId) return;
    let cleanup: (() => void) | undefined;
    try {
      const supabase = createClient();
      const ch = supabase
        .channel(`event-group-${channelId}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "messages", filter: `channel_id=eq.${channelId}` },
          () => {
            void loadGroup();
          }
        )
        .subscribe();
      cleanup = () => {
        void supabase.removeChannel(ch);
      };
    } catch {
      // Optional realtime
    }
    return () => cleanup?.();
  }, [channelId, loadGroup]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim() || sending) return;
    setSending(true);
    try {
      const res = await fetch(`/api/events/${encodeURIComponent(eventId)}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: draft.trim(), isAnnouncement: asAnnouncement }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: GroupMessage;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.message) {
        setError(data.error || "Could not send message.");
        return;
      }
      setMessages((prev) => [...prev, data.message!]);
      setDraft("");
      setAsAnnouncement(false);
    } finally {
      setSending(false);
    }
  }

  return (
    <AppShell
      title="Event group chat"
      subtitle={event ? `${event.title} · ${event.venue}` : "Private event group"}
      rightSlot={
        <Link
          href="/chats"
          className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-ink)]"
        >
          ← Chats
        </Link>
      }
    >
      {loading ? (
        <Card variant="paper" className="py-6 text-center text-xs text-[var(--text-ash)]">
          Loading private group chat...
        </Card>
      ) : error && !event ? (
        <EmptyState title="Access restricted" description={error} />
      ) : event ? (
        <>
          <Card variant="dark" className="space-y-1 text-xs">
            <p className="font-medium">Shift briefing</p>
            <p className="opacity-80">
              {event.venue}, {event.city}
              {event.shiftLabel ? ` · ${event.shiftLabel}` : ""}
            </p>
            {event.dressCode ? (
              <p className="opacity-80">Dress code: {event.dressCode}</p>
            ) : null}
            {event.mapUrl ? (
              <a
                href={event.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex pt-1 font-medium text-[var(--accent-volt)] underline"
              >
                Open venue map →
              </a>
            ) : null}
          </Card>

          {error ? <ErrorState message={error} /> : null}

          <div className="flex flex-col gap-2">
            {messages.length === 0 ? (
              <Card variant="paper" className="py-5 text-center text-xs text-[var(--text-ash)]">
                No messages yet — say hi to your crew!
              </Card>
            ) : (
              messages.map((m) => (
                <Card
                  key={m.id}
                  variant={m.isAnnouncement ? "glass" : "paper"}
                  className="space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium">{m.senderName}</span>
                    {m.isAnnouncement ? <Badge tone="lime">Announcement</Badge> : null}
                  </div>
                  <p className="text-sm text-[var(--text-ink)]">{m.body}</p>
                  <p className="text-[11px] text-[var(--text-ash)]">
                    {new Date(m.createdAt).toLocaleString("en-IN", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </Card>
              ))
            )}
          </div>

          <form onSubmit={handleSend} className="mt-2 space-y-2">
            {isStaff ? (
              <label className="flex items-center gap-2 text-xs text-[var(--text-ash)]">
                <input
                  type="checkbox"
                  checked={asAnnouncement}
                  onChange={(e) => setAsAnnouncement(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[var(--surface-obsidian)]"
                />
                Pin as announcement
              </label>
            ) : null}
            <div className="flex gap-2">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Message your crew group..."
                className={`${inputClassName} rounded-full`}
              />
              <Button type="submit" disabled={sending}>
                {sending ? "..." : "Send"}
              </Button>
            </div>
          </form>
        </>
      ) : null}
    </AppShell>
  );
}
