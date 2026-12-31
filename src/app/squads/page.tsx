"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card, inputClassName } from "@/components/ui/primitives";

interface SquadMember {
  id: string;
  name: string;
  consented: boolean;
}

export default function SquadsPage() {
  const [name, setName] = useState("Chennai Event Squad");
  const [memberInput, setMemberInput] = useState("");
  const [members, setMembers] = useState<SquadMember[]>([
    { id: "m1", name: "Meera Krishnan (Leader)", consented: true },
    { id: "m2", name: "Arjun Nair", consented: true },
    { id: "m3", name: "Riya Menon", consented: false },
  ]);

  function addMember(e: React.FormEvent) {
    e.preventDefault();
    if (memberInput.trim().length < 2) return;
    setMembers((prev) => [...prev, { id: String(Date.now()), name: memberInput.trim(), consented: false }]);
    setMemberInput("");
  }

  function toggleConsent(id: string) {
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, consented: !m.consented } : m)));
  }

  return (
    <AppShell
      title="Squads"
      subtitle="Apply together. Each member must give their own consent before info is shared."
    >
      <Card variant="paper" className="space-y-3">
        <p className="font-display text-sm font-medium">{name}</p>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputClassName}
          aria-label="Squad name"
        />
        <form onSubmit={addMember} className="flex gap-2">
          <input
            value={memberInput}
            onChange={(e) => setMemberInput(e.target.value)}
            placeholder="Invite member by name..."
            className={inputClassName}
          />
          <Button type="submit">Add</Button>
        </form>
      </Card>

      {members.map((m) => (
        <Card key={m.id} variant="paper" className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">{m.name}</p>
          <button type="button" onClick={() => toggleConsent(m.id)}>
            <Badge tone={m.consented ? "mint" : "lime"}>
              {m.consented ? "Consented ✓" : "Pending consent"}
            </Badge>
          </button>
        </Card>
      ))}
    </AppShell>
  );
}
