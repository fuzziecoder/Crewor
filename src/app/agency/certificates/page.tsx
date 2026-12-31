"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card } from "@/components/ui/primitives";

export default function AgencyCertificatesPage() {
  const [published, setPublished] = useState(false);
  const certCode = "CRW-CERT-2027-0042";

  return (
    <AppShell role="agency" title="Certificates" subtitle="Preview before publishing. Issued only for verified attendance.">
      <Card variant="paper" className="space-y-3 border-2 border-dashed border-[var(--border-hairline)] p-6 text-center">
        <Badge tone={published ? "mint" : "lime"} className="mx-auto">
          {published ? "Published" : "Preview draft"}
        </Badge>
        <p className="font-mono text-[11px] text-[var(--text-ash)]">CERTIFICATE OF PARTICIPATION</p>
        <h2 className="font-display text-2xl font-medium">Meera Krishnan</h2>
        <p className="text-xs text-[var(--text-ash)]">
          Grand South Indian Wedding Catering · 6.5 verified hours
        </p>
        <p className="font-mono text-xs text-[var(--text-ink)]">ID: {certCode}</p>
        <Button fullWidth disabled={published} onClick={() => setPublished(true)}>
          {published ? "Published to Work Passport ✓" : "Approve & Publish Certificate"}
        </Button>
      </Card>
    </AppShell>
  );
}
