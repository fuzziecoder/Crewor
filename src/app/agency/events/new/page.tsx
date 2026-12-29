"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card, Field, inputClassName } from "@/components/ui/primitives";
import { parseWhatsAppPost, type ParsedWhatsAppPost } from "@/lib/ai/parse-whatsapp";
import { SAMPLE_WHATSAPP_POST } from "@/lib/data/demo-data";

export default function NewEventImportPage() {
  const [rawText, setRawText] = useState(SAMPLE_WHATSAPP_POST);
  const [parsed, setParsed] = useState<ParsedWhatsAppPost | null>(null);
  const [approved, setApproved] = useState(false);

  function handleExtract() {
    setApproved(false);
    setParsed(parseWhatsAppPost(rawText));
  }

  return (
    <AppShell
      role="agency"
      title="Create event"
      subtitle="Paste a WhatsApp post. Nothing auto-publishes."
    >
      <Card variant="paper" className="space-y-3">
        <Field label="WhatsApp requirement">
          <textarea
            rows={5}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            className={inputClassName}
          />
        </Field>
        <Button fullWidth onClick={handleExtract}>
          Extract fields
        </Button>
      </Card>

      {parsed ? (
        <Card variant="glass" className="space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Review before publishing</p>
            <Badge tone="pink">Draft only</Badge>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-[10px] bg-[var(--surface-paper)] p-2">
              <p className="text-[var(--text-ash)]">Category</p>
              <p className="font-medium">{parsed.category ?? "Missing"}</p>
            </div>
            <div className="rounded-[10px] bg-[var(--surface-paper)] p-2">
              <p className="text-[var(--text-ash)]">City</p>
              <p className="font-medium">{parsed.city ?? "Missing"}</p>
            </div>
            <div className="rounded-[10px] bg-[var(--surface-paper)] p-2">
              <p className="text-[var(--text-ash)]">Headcount</p>
              <p className="font-medium">{parsed.headcount ?? "Missing"}</p>
            </div>
            <div className="rounded-[10px] bg-[var(--surface-paper)] p-2">
              <p className="text-[var(--text-ash)]">Pay (INR)</p>
              <p className="font-medium">{parsed.payAmountInr ? `₹${parsed.payAmountInr}` : "Missing"}</p>
            </div>
          </div>

          {parsed.missingFields.length > 0 ? (
            <div className="rounded-[12px] border border-emerald-200 bg-[#DCFCE7] p-3">
              <p className="font-medium text-emerald-950">Flagged missing fields</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {parsed.missingFields.map((field) => (
                  <Badge key={field} tone="neutral">{field}</Badge>
                ))}
              </div>
            </div>
          ) : null}

          <Button fullWidth variant="volt" disabled={approved} onClick={() => setApproved(true)}>
            {approved ? "Approved & Published ✓" : "Approve & Publish Event"}
          </Button>
        </Card>
      ) : null}
    </AppShell>
  );
}
