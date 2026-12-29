"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card, Field, inputClassName } from "@/components/ui/primitives";
import { DEMO_PAYMENTS } from "@/lib/data/demo-data";

export default function PaymentsPage() {
  const [disputedIds, setDisputedIds] = useState<string[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [note, setNote] = useState("");

  function submitDispute(id: string) {
    if (note.trim().length < 10) return;
    setDisputedIds((prev) => [...prev, id]);
    setActiveId(null);
    setNote("");
  }

  return (
    <AppShell
      title="Payments"
      subtitle="See agreed pay, status, and raise a dispute if anything differs."
    >
      {DEMO_PAYMENTS.map((p) => {
        const isDisputed = disputedIds.includes(p.id);
        return (
          <Card key={p.id} variant="paper" className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-sm font-medium text-[var(--text-ink)]">
                  {p.eventTitle}
                </h2>
                <p className="text-xs text-[var(--text-ash)]">{p.dateLabel}</p>
              </div>
              <Badge tone={isDisputed ? "pink" : p.status === "paid" ? "mint" : "lime"}>
                {isDisputed ? "disputed" : p.status}
              </Badge>
            </div>
            <p className="font-display text-xl font-medium text-[var(--text-ink)]">
              ₹{p.agreedAmountInr.toLocaleString("en-IN")}
            </p>

            {!isDisputed && p.status !== "paid" ? (
              activeId === p.id ? (
                <div className="space-y-2 pt-1">
                  <Field label="Describe discrepancy (min 10 chars)">
                    <textarea
                      rows={2}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      className={inputClassName}
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-2">
                    <Button onClick={() => submitDispute(p.id)}>Submit dispute</Button>
                    <Button variant="secondary" onClick={() => setActiveId(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <Button variant="secondary" onClick={() => setActiveId(p.id)}>
                  Dispute amount or status
                </Button>
              )
            ) : null}
          </Card>
        );
      })}
    </AppShell>
  );
}
