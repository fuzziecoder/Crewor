"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card } from "@/components/ui/primitives";

interface BenefitRow {
  id: string;
  label: string;
  available: number;
  distributed: number;
  eligibility: string;
}

export default function AgencyBenefitsPage() {
  const [items, setItems] = useState<BenefitRow[]>([
    { id: "b1", label: "Event T-shirts", available: 24, distributed: 16, eligibility: "Confirmed crew" },
    { id: "b2", label: "Meal vouchers", available: 24, distributed: 20, eligibility: "Checked-in crew" },
    { id: "b3", label: "Goodies & badge kit", available: 24, distributed: 10, eligibility: "All roles" },
  ]);

  function markOne(id: string) {
    setItems((prev) =>
      prev.map((i) =>
        i.id === id && i.distributed < i.available
          ? { ...i, distributed: i.distributed + 1 }
          : i
      )
    );
  }

  return (
    <AppShell role="agency" title="Benefits & Goodies" subtitle="Atomic distribution checklist & progress.">
      {items.map((item) => {
        const pct = Math.round((item.distributed / item.available) * 100);
        return (
          <Card key={item.id} variant="paper" className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-display text-sm font-medium">{item.label}</p>
                <p className="text-xs text-[var(--text-ash)]">
                  {item.eligibility} · {item.distributed}/{item.available} distributed
                </p>
              </div>
              <Badge tone={pct === 100 ? "mint" : "lime"}>{pct}%</Badge>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-canvas)]">
              <div
                className="h-full rounded-full bg-[var(--surface-obsidian)] transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
            <Button
              variant="secondary"
              disabled={item.distributed >= item.available}
              onClick={() => markOne(item.id)}
              className="text-xs"
            >
              {item.distributed >= item.available ? "All distributed" : "+ Record distribution"}
            </Button>
          </Card>
        );
      })}
    </AppShell>
  );
}
