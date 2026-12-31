"use client";

import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card, inputClassName } from "@/components/ui/primitives";
import { rankCandidatesForRole } from "@/lib/automation/auto-assign";
import { pickNextReplacement } from "@/lib/automation/waitlist";
import { buildSafeCsv } from "@/lib/export/spreadsheet";

interface ApplicantRow {
  id: string;
  eventTitle: string;
  roleTitle: string;
  shift: string;
  name: string;
  city: string;
  languages: string[];
  experienceShifts: number;
  status: "applied" | "shortlisted" | "selected" | "waitlisted" | "rejected";
  skills: string[];
  hasConflict: boolean;
}

const INITIAL_APPLICANTS: ApplicantRow[] = [
  {
    id: "a1",
    eventTitle: "Grand South Indian Wedding Catering",
    roleTitle: "Banquet Service Crew",
    shift: "5:00 PM – 11:30 PM",
    name: "Meera Krishnan",
    city: "Chennai",
    languages: ["Tamil", "English"],
    experienceShifts: 5,
    status: "applied",
    skills: ["Banquet Service", "Hospitality"],
    hasConflict: false,
  },
  {
    id: "a2",
    eventTitle: "Grand South Indian Wedding Catering",
    roleTitle: "Banquet Service Crew",
    shift: "5:00 PM – 11:30 PM",
    name: "Arjun Nair",
    city: "Bengaluru",
    languages: ["English", "Hindi"],
    experienceShifts: 7,
    status: "waitlisted",
    skills: ["Registration Desk", "Hospitality"],
    hasConflict: false,
  },
  {
    id: "a3",
    eventTitle: "Grand South Indian Wedding Catering",
    roleTitle: "Banquet Service Crew",
    shift: "5:00 PM – 11:30 PM",
    name: "Riya Menon",
    city: "Chennai",
    languages: ["Tamil", "English"],
    experienceShifts: 3,
    status: "applied",
    skills: ["Ushering", "Hospitality"],
    hasConflict: true,
  },
];

export default function AgencyApplicationsPage() {
  const [rows, setRows] = useState<ApplicantRow[]>(INITIAL_APPLICANTS);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          r.name.toLowerCase().includes(q) ||
          r.city.toLowerCase().includes(q) ||
          r.languages.some((l) => l.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [rows, query, statusFilter]);

  const recommendations = useMemo(
    () =>
      rankCandidatesForRole(
        rows.map((r) => ({
          id: r.id,
          name: r.name,
          city: r.city,
          skills: r.skills,
          languages: r.languages,
          experienceShifts: r.experienceShifts,
          hasScheduleConflict: r.hasConflict,
          alreadyAssigned: r.status === "selected",
        })),
        {
          requiredCount: 8,
          city: "Chennai",
          requiredSkills: ["Hospitality", "Banquet Service"],
          preferredLanguages: ["Tamil"],
        }
      ),
    [rows]
  );

  function toggleOne(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function bulkUpdate(status: ApplicantRow["status"]) {
    if (selectedIds.length === 0) return;
    setRows((prev) => prev.map((r) => (selectedIds.includes(r.id) ? { ...r, status } : r)));
    setNotice(`Updated ${selectedIds.length} applicant(s) to ${status}. Selection sends an offer; seats lock only after acceptance.`);
    setSelectedIds([]);
  }

  function promoteNextWaitlist() {
    const candidate = pickNextReplacement(
      rows
        .filter((r) => r.status === "waitlisted")
        .map((r, i) => ({
          id: r.id,
          name: r.name,
          waitlistedAt: new Date(Date.now() - i * 1000).toISOString(),
          priority: i + 1,
          hasConflict: r.hasConflict,
        }))
    );
    if (!candidate) {
      setNotice("No eligible waitlisted candidate without schedule conflicts.");
      return;
    }
    setRows((prev) => prev.map((r) => (r.id === candidate.id ? { ...r, status: "selected" } : r)));
    setNotice(`Promoted ${candidate.name} from waitlist and queued an offer.`);
  }

  function exportCsv() {
    const csv = buildSafeCsv(
      rows.map((r) => ({
        event: r.eventTitle,
        role: r.roleTitle,
        shift: r.shift,
        name: r.name,
        city: r.city,
        status: r.status,
      })),
      [
        { key: "event", label: "Event" },
        { key: "role", label: "Role" },
        { key: "shift", label: "Shift" },
        { key: "name", label: "Worker" },
        { key: "city", label: "City" },
        { key: "status", label: "Status" },
      ]
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "crewor-applications.csv";
    a.click();
    URL.revokeObjectURL(url);
    setNotice("Exported safe CSV (formula characters escaped, unconsented phones omitted).");
  }

  return (
    <AppShell
      role="agency"
      title="Applications"
      subtitle="Grouped by event → role → shift. Offers confirm only after worker accepts."
    >
      {notice ? (
        <Card variant="paper" className="border-[var(--accent-mint)] bg-[var(--accent-mint-soft)] text-xs font-medium">
          {notice}
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, city, language..."
          className={inputClassName}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={inputClassName}
        >
          <option value="all">All statuses</option>
          <option value="applied">Applied</option>
          <option value="shortlisted">Shortlisted</option>
          <option value="selected">Selected</option>
          <option value="waitlisted">Waitlisted</option>
          <option value="rejected">Rejected</option>
        </select>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={promoteNextWaitlist} className="flex-1 text-xs">
            Promote waitlist
          </Button>
          <Button variant="secondary" onClick={exportCsv} className="flex-1 text-xs">
            Export CSV
          </Button>
        </div>
      </div>

      {/* Bulk action bar */}
      <Card variant="paper" className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium">{selectedIds.length} selected:</span>
        {(["shortlisted", "selected", "waitlisted", "rejected"] as const).map((st) => (
          <Button
            key={st}
            variant={st === "selected" ? "primary" : "secondary"}
            disabled={selectedIds.length === 0}
            onClick={() => bulkUpdate(st)}
            className="px-3 py-1.5 text-xs capitalize"
          >
            {st}
          </Button>
        ))}
      </Card>

      {/* Applicant cards */}
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
        {filtered.map((r) => (
          <Card key={r.id} variant="paper" className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <label className="flex items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(r.id)}
                  onChange={() => toggleOne(r.id)}
                  className="mt-1"
                />
                <div>
                  <p className="font-display text-sm font-medium">{r.name}</p>
                  <p className="text-xs text-[var(--text-ash)]">
                    {r.city} · {r.experienceShifts} verified shifts · {r.languages.join(", ")}
                  </p>
                </div>
              </label>
              <Badge tone={r.status === "selected" ? "mint" : r.hasConflict ? "pink" : "neutral"}>
                {r.status}
              </Badge>
            </div>
            <p className="text-[11px] text-[var(--text-ash)]">
              {r.eventTitle} · {r.roleTitle} ({r.shift})
            </p>
          </Card>
        ))}
      </div>

      {/* Smart auto-assign recommendations (requires agency approval) */}
      <Card variant="paper" className="space-y-2.5">
        <div className="flex items-center justify-between">
          <p className="font-display text-sm font-medium">Smart Auto-Assign Recommendations</p>
          <Badge tone="lime">Approval required</Badge>
        </div>
        {recommendations.map((rec) => (
          <div
            key={rec.candidate.id}
            className="flex items-center justify-between rounded-[12px] bg-[var(--surface-canvas)] px-3 py-2 text-xs"
          >
            <div>
              <p className="font-medium">{rec.candidate.name}</p>
              <p className="text-[var(--text-ash)]">
                {rec.eligible ? rec.reasons.join(" · ") : rec.blockedReason}
              </p>
            </div>
            <Badge tone={rec.eligible ? "mint" : "pink"}>
              {rec.eligible ? `Score ${rec.score}` : "Blocked"}
            </Badge>
          </div>
        ))}
      </Card>
    </AppShell>
  );
}
