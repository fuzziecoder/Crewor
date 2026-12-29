"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card, ErrorState, Field, inputClassName } from "@/components/ui/primitives";

interface CrewMember {
  id: string;
  name: string;
  code: string;
  checkedInAt: string | null;
}

export default function TeamLeaderPage() {
  const [scanInput, setScanInput] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [crew, setCrew] = useState<CrewMember[]>([
    { id: "c1", name: "Meera Krishnan", code: "CRW-2027-KAV-0042", checkedInAt: null },
    { id: "c2", name: "Arjun Nair", code: "CRW-2027-KAV-0043", checkedInAt: "4:45 PM" },
  ]);

  function handleScan(e: React.FormEvent) {
    e.preventDefault();
    const code = scanInput.trim().toUpperCase();
    const member = crew.find((c) => c.code === code);
    if (!member) {
      setMessage(null);
      setError("QR code not found in your confirmed roster.");
      return;
    }
    if (member.checkedInAt) {
      setMessage(null);
      setError(`Duplicate scan blocked: ${member.name} already checked in at ${member.checkedInAt}.`);
      return;
    }
    const time = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    setCrew((prev) => prev.map((c) => (c.id === member.id ? { ...c, checkedInAt: time } : c)));
    setError(null);
    setMessage(`Checked in ${member.name} at ${time}.`);
    setScanInput("");
  }

  return (
    <AppShell
      title="My team & QR scanner"
      subtitle="Duplicate QR scans are blocked; corrections are audited."
      showBottomNav={false}
    >
      {error ? <ErrorState message={error} /> : null}
      {message ? (
        <Card variant="glass" className="text-xs font-medium text-[var(--text-ink)]">
          {message}
        </Card>
      ) : null}

      <Card variant="paper">
        <form onSubmit={handleScan} className="space-y-3">
          <Field label="Scan or enter worker QR code" hint="Try CRW-2027-KAV-0042 (new) or CRW-2027-KAV-0043 (duplicate).">
            <input
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              placeholder="CRW-2027-KAV-0042"
              className={inputClassName}
            />
          </Field>
          <Button type="submit" fullWidth>
            Record check-in
          </Button>
        </form>
      </Card>

      <div className="space-y-2">
        {crew.map((m) => (
          <Card key={m.id} variant="paper" className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">{m.name}</p>
              <p className="font-mono text-[11px] text-[var(--text-ash)]">{m.code}</p>
            </div>
            <Badge tone={m.checkedInAt ? "mint" : "neutral"}>
              {m.checkedInAt ? `In · ${m.checkedInAt}` : "Pending"}
            </Badge>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}
