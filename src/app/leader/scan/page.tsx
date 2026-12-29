"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card, ErrorState, Field, inputClassName } from "@/components/ui/primitives";

export default function LeaderScanPage() {
  const [scanInput, setScanInput] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checkedIn, setCheckedIn] = useState<Record<string, string>>({
    "CRW-2027-KAV-0043": "4:45 PM",
  });

  function handleScan(e: React.FormEvent) {
    e.preventDefault();
    const code = scanInput.trim().toUpperCase();
    if (!code.startsWith("CRW-")) {
      setMessage(null);
      setError("Invalid QR code.");
      return;
    }
    if (checkedIn[code]) {
      setMessage(null);
      setError(`Duplicate scan blocked: already checked in at ${checkedIn[code]}.`);
      return;
    }
    const now = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    setCheckedIn((prev) => ({ ...prev, [code]: now }));
    setError(null);
    setMessage(`Checked in ${code} at ${now}.`);
    setScanInput("");
  }

  return (
    <AppShell role="team_leader" title="Scan QR" subtitle="Duplicate scans are blocked automatically.">
      {error ? <ErrorState message={error} /> : null}
      {message ? <Card variant="glass" className="text-xs font-medium">{message}</Card> : null}

      <Card variant="paper">
        <form onSubmit={handleScan} className="space-y-3">
          <Field label="Worker QR code" hint="Try CRW-2027-KAV-0042 (new) or CRW-2027-KAV-0043 (duplicate).">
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

      {Object.entries(checkedIn).map(([code, time]) => (
        <Card key={code} variant="paper" className="flex items-center justify-between">
          <span className="font-mono text-xs">{code}</span>
          <Badge tone="mint">In · {time}</Badge>
        </Card>
      ))}
    </AppShell>
  );
}
