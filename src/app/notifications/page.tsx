"use client";

import Link from "next/link";
import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card } from "@/components/ui/primitives";

interface NotifItem {
  id: string;
  title: string;
  body: string;
  href: string;
  read: boolean;
}

export default function NotificationsPage() {
  const [items, setItems] = useState<NotifItem[]>([
    {
      id: "n1",
      title: "Offer ready — Grand Wedding Catering",
      body: "Accept to confirm your seat before the shift fills.",
      href: "/applications",
      read: false,
    },
    {
      id: "n2",
      title: "Shift reminder",
      body: "Keep your Crewor QR pass ready at Ballroom B gate.",
      href: "/pass",
      read: true,
    },
  ]);

  const unread = items.filter((i) => !i.read).length;

  return (
    <AppShell
      title="Notifications"
      subtitle={`${unread} unread · Web Push activates once VAPID keys are configured.`}
      rightSlot={
        <Button
          variant="secondary"
          onClick={() => setItems((prev) => prev.map((i) => ({ ...i, read: true })))}
          className="px-3 py-1 text-[11px]"
        >
          Mark all read
        </Button>
      }
    >
      {items.map((n) => (
        <Link
          key={n.id}
          href={n.href}
          onClick={() =>
            setItems((prev) => prev.map((i) => (i.id === n.id ? { ...i, read: true } : i)))
          }
        >
          <Card variant="paper" className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium">{n.title}</p>
              {!n.read ? <Badge tone="lime">New</Badge> : null}
            </div>
            <p className="text-xs text-[var(--text-ash)]">{n.body}</p>
          </Card>
        </Link>
      ))}
    </AppShell>
  );
}
