"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { WorkerProfileCard } from "@/components/profile/worker-profile-card";
import { Badge, Button, Card, EmptyState, Field, inputClassName } from "@/components/ui/primitives";
import {
  resolveCardContact,
  type CardContactInfo,
} from "@/lib/profile/contact-reveal";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type EventAppStatus =
  | "applied"
  | "shortlisted"
  | "selected"
  | "accepted"
  | "waitlisted"
  | "rejected";

export interface EventApplicantItem {
  id: string;
  workerId: string;
  name: string;
  city: string;
  roleTitle: string;
  bio?: string | null;
  avatarUrl?: string | null;
  skills?: string[];
  languages: string;
  languagesList?: string[];
  ageVerified?: boolean;
  eventsCount?: number;
  hoursCount?: number;
  reliabilityLabel?: string;
  experience: string;
  status: EventAppStatus;
  phoneConsented: boolean;
  agreedPayInr: number | null;
  contact?: CardContactInfo;
  answers?: Array<{ fieldKey: string; label: string; value: string; images?: string[] }>;
}

export interface EventTaskItem {
  id: string;
  title: string;
  assigneeIds: string[];
  startTime: string;
  endTime: string;
  note: string;
  status: "todo" | "doing" | "done";
}

export interface EventBenefitItem {
  id: string;
  label: string;
  quantity: number;
  distributed: number;
}

export type EventPaymentStatus = "pending" | "processing" | "paid" | "failed" | "disputed";

export interface EventPaymentItem {
  workerId: string;
  workerName: string;
  roleTitle: string;
  amountInr: number;
  dueDate: string;
  status: EventPaymentStatus;
}

export interface EventOperationsProps {
  eventId: string;
  eventTitle: string;
  city: string;
  dateLabel: string;
  statusLabel: string;
  headcount: number;
  defaultPayInr: number;
  initialApplicants: EventApplicantItem[];
  initialBenefits: EventBenefitItem[];
  initialTab?: "applications" | "tasks" | "benefits" | "payments";
}

type OpTab = "applications" | "tasks" | "benefits" | "payments";

const STATUS_BADGE_TONE: Record<EventAppStatus, "mint" | "lime" | "pink" | "neutral"> = {
  accepted: "mint",
  selected: "lime",
  shortlisted: "lime",
  applied: "neutral",
  waitlisted: "neutral",
  rejected: "pink",
};

const PAYMENT_STATUS_OPTIONS: EventPaymentStatus[] = [
  "pending",
  "processing",
  "paid",
  "failed",
  "disputed",
];

const PAYMENT_TONE: Record<EventPaymentStatus, "mint" | "lime" | "pink" | "neutral"> = {
  paid: "mint",
  processing: "lime",
  pending: "neutral",
  failed: "pink",
  disputed: "pink",
};

export function EventOperationsClient({
  eventId,
  eventTitle,
  city,
  dateLabel,
  statusLabel,
  headcount,
  defaultPayInr,
  initialApplicants,
  initialBenefits,
  initialTab = "applications",
}: EventOperationsProps) {
  const [tab, setTab] = useState<OpTab>(initialTab);
  const [applicants, setApplicants] = useState<EventApplicantItem[]>(initialApplicants);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | EventAppStatus>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeApplicantId, setActiveApplicantId] = useState<string | null>(null);
  const [savedWorkerIds, setSavedWorkerIds] = useState<string[]>([]);
  const [exporting, setExporting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!activeApplicantId) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setActiveApplicantId(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeApplicantId]);

  // Tasks state (assignable ONLY to accepted members of THIS event)
  const [tasks, setTasks] = useState<EventTaskItem[]>([]);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskStart, setTaskStart] = useState("09:00");
  const [taskEnd, setTaskEnd] = useState("13:00");
  const [taskNote, setTaskNote] = useState("");
  const [taskAssigneeIds, setTaskAssigneeIds] = useState<string[]>([]);

  // Benefits state
  const [benefits, setBenefits] = useState<EventBenefitItem[]>(initialBenefits);
  const [benefitLabel, setBenefitLabel] = useState("");
  const [benefitQty, setBenefitQty] = useState(String(Math.max(headcount, 10)));

  // Payment overrides keyed by workerId
  const [paymentOverrides, setPaymentOverrides] = useState<
    Record<string, { status: EventPaymentStatus; dueDate: string; amountInr: number }>
  >({});

  // ONLY accepted volunteers for this specific event
  const acceptedMembers = useMemo(
    () => applicants.filter((a) => a.status === "accepted"),
    [applicants]
  );

  const filteredApplicants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applicants.filter((a) => {
      if (statusFilter !== "all" && a.status !== statusFilter) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.city.toLowerCase().includes(q) ||
        a.roleTitle.toLowerCase().includes(q) ||
        a.languages.toLowerCase().includes(q)
      );
    });
  }, [applicants, search, statusFilter]);

  const spotsLeft = Math.max(0, headcount - acceptedMembers.length);

  function showNotice(msg: string) {
    setFeedback(msg);
  }

  function toggleSavedWorker(workerId: string) {
    setSavedWorkerIds((prev) =>
      prev.includes(workerId)
        ? prev.filter((id) => id !== workerId)
        : [...prev, workerId]
    );
  }

  async function updateStatus(ids: string[], nextStatus: EventAppStatus) {
    if (ids.length === 0) return;
    const dbStatus = nextStatus === "accepted" ? "selected" : nextStatus;

    // Optimistically update status in UI (keeping contact strictly locked until server confirms reveal).
    setApplicants((prev) =>
      prev.map((a) => {
        if (!ids.includes(a.id)) return a;
        const nextContact = resolveCardContact({
          status: nextStatus,
          phone: a.contact?.phone ?? null,
          email: a.contact?.email ?? null,
        });
        return { ...a, status: nextStatus, contact: nextContact };
      })
    );
    setSelectedIds([]);

    // Persist real Supabase applications and refresh server-gated contact info.
    const realIds = ids.filter((id) => UUID_RE.test(id));
    if (realIds.length > 0) {
      let failed = 0;
      const results = await Promise.all(
        realIds.map(async (appId) => {
          try {
            const res = await fetch(`/api/agency/applications/${encodeURIComponent(appId)}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ status: dbStatus }),
            });
            if (!res.ok) {
              failed += 1;
              return null;
            }
            const data = (await res.json().catch(() => ({}))) as {
              contact?: CardContactInfo;
            };
            return { appId, contact: data.contact };
          } catch {
            failed += 1;
            return null;
          }
        })
      );

      setApplicants((prev) =>
        prev.map((a) => {
          const hit = results.find((r) => r?.appId === a.id);
          if (!hit?.contact) return a;
          return { ...a, contact: hit.contact };
        })
      );

      if (failed > 0) {
        showNotice(`Updated with ${failed} error${failed > 1 ? "s" : ""}. Please refresh and retry.`);
        return;
      }
    }

    showNotice(
      nextStatus === "accepted"
        ? `Marked ${ids.length} volunteer${ids.length > 1 ? "s" : ""} as accepted. Mobile number & email are now unlocked.`
        : `Updated ${ids.length} application${ids.length > 1 ? "s" : ""} to "${nextStatus}".`
    );
  }

  function toggleSelected(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function toggleTaskAssignee(workerId: string) {
    setTaskAssigneeIds((prev) =>
      prev.includes(workerId)
        ? prev.filter((id) => id !== workerId)
        : [...prev, workerId]
    );
  }

  function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    if (!taskTitle.trim()) {
      showNotice("Enter a task title first.");
      return;
    }
    if (taskAssigneeIds.length === 0) {
      showNotice("Select at least one accepted volunteer from this event.");
      return;
    }
    if (!taskStart || !taskEnd) {
      showNotice("Specify both start and end timings for this task.");
      return;
    }
    const newTask: EventTaskItem = {
      id: `task-${Date.now()}`,
      title: taskTitle.trim(),
      assigneeIds: taskAssigneeIds,
      startTime: taskStart,
      endTime: taskEnd,
      note: taskNote.trim(),
      status: "todo",
    };
    setTasks((prev) => [newTask, ...prev]);
    setTaskTitle("");
    setTaskNote("");
    setTaskAssigneeIds([]);
    showNotice(`Assigned "${newTask.title}" (${taskStart}–${taskEnd}) to ${newTask.assigneeIds.length} accepted member${newTask.assigneeIds.length > 1 ? "s" : ""}.`);
  }

  function cycleTaskStatus(taskId: string) {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const next: EventTaskItem["status"] =
          t.status === "todo" ? "doing" : t.status === "doing" ? "done" : "todo";
        return { ...t, status: next };
      })
    );
  }

  function handleAddBenefit(e: React.FormEvent) {
    e.preventDefault();
    const qty = Number(benefitQty);
    if (!benefitLabel.trim() || !Number.isFinite(qty) || qty < 1) {
      showNotice("Enter a benefit name and valid quantity.");
      return;
    }
    setBenefits((prev) => [
      ...prev,
      { id: `ben-${Date.now()}`, label: benefitLabel.trim(), quantity: Math.floor(qty), distributed: 0 },
    ]);
    setBenefitLabel("");
    showNotice(`Added "${benefitLabel.trim()}" to this event's benefits checklist.`);
  }

  function adjustDistributed(id: string, delta: number) {
    setBenefits((prev) =>
      prev.map((b) =>
        b.id === id
          ? { ...b, distributed: Math.max(0, Math.min(b.quantity, b.distributed + delta)) }
          : b
      )
    );
  }

  const paymentRows: EventPaymentItem[] = useMemo(() => {
    return acceptedMembers.map((m) => {
      const override = paymentOverrides[m.workerId];
      return {
        workerId: m.workerId,
        workerName: m.name,
        roleTitle: m.roleTitle,
        amountInr: override?.amountInr ?? m.agreedPayInr ?? defaultPayInr,
        dueDate: override?.dueDate ?? "Event close + 3 days",
        status: override?.status ?? "pending",
      };
    });
  }, [acceptedMembers, paymentOverrides, defaultPayInr]);

  function updatePaymentStatus(workerId: string, status: EventPaymentStatus) {
    const member = acceptedMembers.find((m) => m.workerId === workerId);
    setPaymentOverrides((prev) => ({
      ...prev,
      [workerId]: {
        amountInr: prev[workerId]?.amountInr ?? member?.agreedPayInr ?? defaultPayInr,
        dueDate: prev[workerId]?.dueDate ?? "Event close + 3 days",
        status,
      },
    }));
    showNotice(`Updated payment record status to "${status}".`);
  }

  const workerNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const a of acceptedMembers) {
      map.set(a.workerId, a.name);
    }
    return map;
  }, [acceptedMembers]);

  async function handleExportExcel() {
    setExporting(true);
    try {
      const res = await fetch("/api/agency/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId,
          eventTitle,
          includePhone: false,
          columns: ["name", "age", "city", "role", "email", "languages"],
          rows: filteredApplicants.map((a) => ({
            name: a.name,
            age: "—",
            city: a.city,
            role: a.roleTitle,
            email: "—",
            languages: a.languages,
          })),
        }),
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => null);
        showNotice(errBody?.error || "Could not export Excel file. Please try again.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const safeName = eventId.replace(/[^a-z0-9-_]/gi, "") || "event";
      a.download = `crewor-${safeName}.xls`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showNotice(`Exported ${filteredApplicants.length} row(s) to Excel.`);
    } catch {
      showNotice("Could not export Excel file. Please try again.");
    } finally {
      setExporting(false);
    }
  }

  const tabs: Array<{ id: OpTab; label: string; count?: number }> = [
    { id: "applications", label: "Applications", count: applicants.length },
    { id: "tasks", label: "Tasks", count: acceptedMembers.length },
    { id: "benefits", label: "Benefits & kits", count: benefits.length },
    { id: "payments", label: "Payments", count: acceptedMembers.length },
  ];

  return (
    <AppShell
      role="agency"
      title={eventTitle}
      subtitle={`${city} · ${dateLabel} · ${acceptedMembers.length}/${headcount} accepted (${spotsLeft} spots left)`}
      rightSlot={
        <Link
          href="/agency/events"
          className="inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-ink)] hover:border-[var(--surface-obsidian)]"
        >
          ← Events
        </Link>
      }
    >
      {/* Event status summary */}
      <Card variant="dark" className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-[11px] uppercase tracking-wider text-white/60">Event workspace</p>
          <p className="text-sm font-medium text-white">
            {acceptedMembers.length} accepted · {applicants.length} applicants · {tasks.length} tasks
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="mint">{statusLabel}</Badge>
          <Link
            href={`/events/${eventId}`}
            className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-medium text-white hover:bg-white/20"
          >
            Public view →
          </Link>
        </div>
      </Card>

      {/* Per-event operations tabs */}
      <div
        role="tablist"
        aria-label="Event operations"
        className="flex gap-1.5 overflow-x-auto pb-1"
      >
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`shrink-0 rounded-full border px-4 py-2 text-xs font-medium transition ${active
                  ? "border-[var(--surface-obsidian)] bg-[var(--surface-obsidian)] text-[var(--text-on-dark)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface-paper)] text-[var(--text-ink)] hover:border-[var(--surface-obsidian)]/40"
                }`}
            >
              {t.label}
              {typeof t.count === "number" ? ` (${t.count})` : ""}
            </button>
          );
        })}
      </div>

      {feedback ? (
        <Card variant="paper" className="flex items-center justify-between gap-2 border-[var(--accent-volt)] bg-[#DCFCE7] py-2.5 text-xs text-[var(--text-ink)]">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="font-semibold underline"
          >
            Dismiss
          </button>
        </Card>
      ) : null}

      {/* APPLICATIONS TAB */}
      {tab === "applications" ? (
        <div className="space-y-3">
          <Card variant="paper" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, city, language..."
                  className={`${inputClassName} w-52`}
                />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as "all" | EventAppStatus)}
                  aria-label="Filter applications by status"
                  className={`${inputClassName} w-auto`}
                >
                  <option value="all">All statuses</option>
                  <option value="applied">Applied</option>
                  <option value="shortlisted">Shortlisted</option>
                  <option value="selected">Selected</option>
                  <option value="accepted">Accepted</option>
                  <option value="waitlisted">Waitlisted</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              <button
                type="button"
                onClick={handleExportExcel}
                disabled={exporting}
                className="inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-ink)] hover:border-[var(--surface-obsidian)] disabled:opacity-60"
              >
                {exporting ? "Exporting..." : "Export to Excel"}
              </button>
            </div>

            {selectedIds.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 rounded-[12px] bg-[var(--surface-bone)] p-2.5 text-xs">
                <span className="font-medium">{selectedIds.length} selected:</span>
                <Button variant="secondary" onClick={() => updateStatus(selectedIds, "shortlisted")}>
                  Shortlist
                </Button>
                <Button variant="secondary" onClick={() => updateStatus(selectedIds, "selected")}>
                  Select
                </Button>
                <Button onClick={() => updateStatus(selectedIds, "accepted")}>
                  Accept into crew
                </Button>
                <Button variant="secondary" onClick={() => updateStatus(selectedIds, "waitlisted")}>
                  Waitlist
                </Button>
                <Button variant="secondary" onClick={() => updateStatus(selectedIds, "rejected")}>
                  Reject
                </Button>
              </div>
            ) : null}
          </Card>

          {filteredApplicants.length === 0 ? (
            <EmptyState
              title="No applications for this event yet"
              description="When volunteers apply to this event, they will appear right here for review and assignment."
            />
          ) : (
            <div className="space-y-2">
              {filteredApplicants.map((app) => {
                const checked = selectedIds.includes(app.id);
                const initials =
                  app.name
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((p) => p[0] ?? "")
                    .join("")
                    .toUpperCase() || "CW";
                return (
                  <Card
                    key={app.id}
                    variant="paper"
                    className="space-y-2.5 transition hover:border-[var(--surface-obsidian)]/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-1 items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelected(app.id)}
                          aria-label={`Select ${app.name}`}
                          className="mt-2.5 h-4 w-4 shrink-0 accent-[var(--surface-obsidian)]"
                        />
                        <button
                          type="button"
                          onClick={() => setActiveApplicantId(app.id)}
                          className="flex min-w-0 flex-1 items-start gap-3 text-left"
                        >
                          {app.avatarUrl ? (
                            <Image
                              src={app.avatarUrl}
                              alt={`${app.name} avatar`}
                              width={40}
                              height={40}
                              className="h-10 w-10 shrink-0 rounded-full border border-[var(--border-hairline)] object-cover"
                            />
                          ) : (
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent-mint-soft)] font-display text-xs font-semibold text-[#14532d]">
                              {initials}
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-display text-sm font-medium text-[var(--text-ink)] hover:underline">
                              {app.name}
                            </p>
                            <p className="truncate text-xs text-[var(--text-ash)]">
                              {app.roleTitle} · {app.city} · {app.languages} · {app.experience}
                            </p>
                            {app.answers && app.answers.length > 0 ? (
                              <div className="mt-1.5 flex flex-wrap gap-1.5">
                                {app.answers.map((ans) => (
                                  <span
                                    key={ans.fieldKey}
                                    className="rounded-full bg-[var(--surface-bone)] px-2.5 py-0.5 text-[11px] text-[var(--text-ink)]"
                                  >
                                    <span className="text-[var(--text-ash)]">{ans.label}:</span>{" "}
                                    <span className="font-medium">{ans.value}</span>
                                  </span>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        </button>
                      </div>
                      <Badge tone={STATUS_BADGE_TONE[app.status]}>{app.status}</Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 pl-6">
                      <button
                        type="button"
                        onClick={() => setActiveApplicantId(app.id)}
                        className="rounded-full bg-[var(--surface-obsidian)] px-3 py-1 text-[11px] font-medium text-white transition hover:opacity-90"
                      >
                        View profile card
                      </button>
                      {app.status !== "shortlisted" && app.status !== "accepted" ? (
                        <button
                          type="button"
                          onClick={() => void updateStatus([app.id], "shortlisted")}
                          className="rounded-full border border-[var(--border-hairline)] px-3 py-1 text-[11px] font-medium hover:border-[var(--surface-obsidian)]"
                        >
                          Shortlist
                        </button>
                      ) : null}
                      {app.status !== "accepted" ? (
                        <button
                          type="button"
                          onClick={() => void updateStatus([app.id], "accepted")}
                          className="rounded-full bg-[var(--accent-volt)] px-3 py-1 text-[11px] font-semibold text-[var(--surface-obsidian)]"
                        >
                          Accept
                        </button>
                      ) : null}
                      {app.status !== "waitlisted" && app.status !== "accepted" ? (
                        <button
                          type="button"
                          onClick={() => void updateStatus([app.id], "waitlisted")}
                          className="rounded-full border border-[var(--border-hairline)] px-3 py-1 text-[11px] font-medium hover:border-[var(--surface-obsidian)]"
                        >
                          Waitlist
                        </button>
                      ) : null}
                      {app.status !== "rejected" ? (
                        <button
                          type="button"
                          onClick={() => void updateStatus([app.id], "rejected")}
                          className="rounded-full border border-[var(--border-hairline)] px-3 py-1 text-[11px] font-medium text-red-700 hover:border-red-400"
                        >
                          Reject
                        </button>
                      ) : null}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Profile Card Popup Modal (opens when clicking any applicant) */}
          {activeApplicantId
            ? (() => {
                const idx = filteredApplicants.findIndex((a) => a.id === activeApplicantId);
                const app =
                  idx >= 0
                    ? filteredApplicants[idx]!
                    : applicants.find((a) => a.id === activeApplicantId);
                if (!app) return null;
                const cardContact: CardContactInfo =
                  app.contact ?? resolveCardContact({ status: app.status });
                const isSaved = savedWorkerIds.includes(app.workerId);
                const prevApp = idx > 0 ? filteredApplicants[idx - 1] : null;
                const nextApp =
                  idx >= 0 && idx < filteredApplicants.length - 1
                    ? filteredApplicants[idx + 1]
                    : null;

                return (
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={`${app.name} profile card`}
                    onClick={() => setActiveApplicantId(null)}
                    className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/45 p-4 backdrop-blur-xs"
                  >
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="relative my-auto w-full max-w-[332px] space-y-2"
                    >
                      <div className="flex items-center justify-between px-1">
                        <Badge tone={STATUS_BADGE_TONE[app.status]}>{app.status}</Badge>
                        <button
                          type="button"
                          onClick={() => setActiveApplicantId(null)}
                          aria-label="Close profile card"
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-sm font-semibold text-[var(--text-ink)] shadow-sm transition hover:bg-[var(--surface-canvas)]"
                        >
                          ✕
                        </button>
                      </div>

                      <WorkerProfileCard
                        name={app.name}
                        city={app.city}
                        bio={app.bio ?? `${app.roleTitle} applicant · ${app.experience}`}
                        avatarUrl={app.avatarUrl ?? null}
                        skills={
                          app.skills && app.skills.length > 0 ? app.skills : [app.roleTitle]
                        }
                        languages={
                          app.languagesList ??
                          (app.languages !== "—"
                            ? app.languages
                                .split(",")
                                .map((s) => s.trim())
                                .filter(Boolean)
                            : [])
                        }
                        ageVerified={Boolean(app.ageVerified)}
                        eventsCount={app.eventsCount ?? 0}
                        hoursCount={app.hoursCount ?? 0}
                        reliabilityLabel={
                          app.reliabilityLabel ??
                          ((app.eventsCount ?? 0) > 0 ? "Verified" : "New")
                        }
                        contact={cardContact}
                        compact
                        saved={isSaved}
                        onToggleSave={() => toggleSavedWorker(app.workerId)}
                        footer={
                          <div className="space-y-2">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                aria-label={`Accept ${app.name}`}
                                onClick={() => void updateStatus([app.id], "accepted")}
                                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[var(--surface-obsidian)] px-3.5 py-2 text-xs font-medium text-white transition hover:opacity-92"
                              >
                                <svg
                                  width="13"
                                  height="13"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="var(--accent-volt)"
                                  strokeWidth="2.4"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  aria-hidden="true"
                                >
                                  <polyline points="20 6 9 17 4 12" />
                                </svg>
                                <span>
                                  {app.status === "accepted"
                                    ? "Accepted ✓"
                                    : "Select & Accept"}
                                </span>
                              </button>

                              <button
                                type="button"
                                aria-label={`Shortlist ${app.name}`}
                                title="Shortlist"
                                onClick={() => void updateStatus([app.id], "shortlisted")}
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--accent-volt)] bg-[var(--accent-volt)] text-xs font-semibold text-[var(--text-ink)] transition hover:brightness-95"
                              >
                                SL
                              </button>
                            </div>

                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                aria-label={`Waitlist ${app.name}`}
                                onClick={() => void updateStatus([app.id], "waitlisted")}
                                className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-canvas)] py-1.5 text-[11px] font-medium text-[var(--text-ink)] transition hover:border-[var(--surface-obsidian)]"
                              >
                                ◷ Waitlist
                              </button>
                              <button
                                type="button"
                                aria-label={`Reject ${app.name}`}
                                onClick={() => void updateStatus([app.id], "rejected")}
                                className="rounded-full border border-red-200 bg-red-50 py-1.5 text-[11px] font-medium text-red-700 transition hover:bg-red-100"
                              >
                                ✕ Reject
                              </button>
                            </div>

                            {prevApp || nextApp ? (
                              <div className="flex items-center justify-between pt-0.5 text-xs">
                                <button
                                  type="button"
                                  disabled={!prevApp}
                                  onClick={() =>
                                    prevApp && setActiveApplicantId(prevApp.id)
                                  }
                                  className="font-medium text-[var(--text-ash)] disabled:opacity-40"
                                >
                                  ← Previous
                                </button>
                                <button
                                  type="button"
                                  disabled={!nextApp}
                                  onClick={() =>
                                    nextApp && setActiveApplicantId(nextApp.id)
                                  }
                                  className="font-medium text-[var(--text-ink)] disabled:opacity-40"
                                >
                                  Next →
                                </button>
                              </div>
                            ) : null}
                          </div>
                        }
                      />

                      {app.answers && app.answers.length > 0 ? (
                        <Card variant="paper" className="space-y-2 rounded-[20px] p-3 text-xs shadow-lg">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-ash)]">
                            Submitted application answers
                          </p>
                          <div className="space-y-2">
                            {app.answers.map((ans) => (
                              <div
                                key={ans.fieldKey}
                                className="space-y-1.5 border-b border-[var(--border-hairline)] pb-2 last:border-b-0 last:pb-0"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <span className="text-[var(--text-ash)]">{ans.label}</span>
                                  {!ans.images || ans.images.length === 0 ? (
                                    <span className="max-w-[60%] break-words text-right font-medium text-[var(--text-ink)]">
                                      {/\.(jpe?g|png|webp|heic)\b/i.test(ans.value)
                                        ? "Legacy upload (re-apply to attach photo preview)"
                                        : ans.value}
                                    </span>
                                  ) : null}
                                </div>
                                {ans.images && ans.images.length > 0 ? (
                                  <div className="grid grid-cols-3 gap-2 pt-0.5">
                                    {ans.images.map((imgUrl, idx) => (
                                      <a
                                        key={`${ans.fieldKey}-${idx}`}
                                        href={imgUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="group relative aspect-square overflow-hidden rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-bone)]"
                                      >
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                          src={imgUrl}
                                          alt={`${ans.label} ${idx + 1}`}
                                          className="h-full w-full object-cover transition group-hover:scale-105"
                                        />
                                      </a>
                                    ))}
                                  </div>
                                ) : null}
                              </div>
                            ))}
                          </div>
                        </Card>
                      ) : null}
                    </div>
                  </div>
                );
              })()
            : null}
        </div>
      ) : null}

      {/* TASKS TAB — ONLY accepted members of THIS event */}
      {tab === "tasks" ? (
        <div className="space-y-3">
          {acceptedMembers.length === 0 ? (
            <EmptyState
              title="No accepted volunteers yet"
              description="Accept volunteers in the Applications tab first. Only accepted members of this event will appear here for task assignment."
            />
          ) : (
            <>
              <Card variant="paper" className="space-y-3">
                <div>
                  <h2 className="font-display text-sm font-medium text-[var(--text-ink)]">
                    Assign task to accepted crew ({acceptedMembers.length})
                  </h2>
                  <p className="text-xs text-[var(--text-ash)]">
                    Only volunteers accepted for this specific event appear below. Choose who works and set their exact timing.
                  </p>
                </div>

                <form onSubmit={handleAddTask} className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <Field label="Task title">
                      <input
                        value={taskTitle}
                        onChange={(e) => setTaskTitle(e.target.value)}
                        placeholder="e.g. Gate A registration desk"
                        className={inputClassName}
                      />
                    </Field>
                    <Field label="Start time">
                      <input
                        type="time"
                        value={taskStart}
                        onChange={(e) => setTaskStart(e.target.value)}
                        className={inputClassName}
                      />
                    </Field>
                    <Field label="End time">
                      <input
                        type="time"
                        value={taskEnd}
                        onChange={(e) => setTaskEnd(e.target.value)}
                        className={inputClassName}
                      />
                    </Field>
                  </div>

                  <Field label="Location / note (optional)">
                    <input
                      value={taskNote}
                      onChange={(e) => setTaskNote(e.target.value)}
                      placeholder="e.g. Report to lobby desk 15 mins early"
                      className={inputClassName}
                    />
                  </Field>

                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-[var(--text-ink)]">
                      Select accepted members ({taskAssigneeIds.length} chosen)
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {acceptedMembers.map((member) => {
                        const picked = taskAssigneeIds.includes(member.workerId);
                        return (
                          <button
                            key={member.workerId}
                            type="button"
                            onClick={() => toggleTaskAssignee(member.workerId)}
                            aria-pressed={picked}
                            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${picked
                                ? "border-[var(--surface-obsidian)] bg-[var(--surface-obsidian)] text-[var(--text-on-dark)]"
                                : "border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-ink)] hover:border-[var(--surface-obsidian)]/40"
                              }`}
                          >
                            {picked ? `${member.name} ✓` : member.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <Button type="submit">Assign task</Button>
                </form>
              </Card>

              <div className="space-y-2">
                {tasks.length === 0 ? (
                  <EmptyState
                    title="No tasks assigned yet"
                    description="Use the form above to assign timed tasks to your accepted volunteers."
                  />
                ) : (
                  tasks.map((task) => (
                    <Card key={task.id} variant="paper" className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-display text-sm font-medium text-[var(--text-ink)]">
                            {task.title}
                          </p>
                          <p className="text-xs text-[var(--text-ash)]">
                            Timing: {task.startTime} – {task.endTime}
                            {task.note ? ` · ${task.note}` : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => cycleTaskStatus(task.id)}
                          className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3 py-1 text-[11px] font-medium capitalize hover:border-[var(--surface-obsidian)]"
                        >
                          {task.status === "todo" ? "To do" : task.status === "doing" ? "Doing" : "Done"}
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {task.assigneeIds.map((wid) => (
                          <Badge key={wid} tone="mint">
                            {workerNameById.get(wid) ?? "Volunteer"}
                          </Badge>
                        ))}
                      </div>
                    </Card>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      ) : null}

      {/* BENEFITS & KITS TAB */}
      {tab === "benefits" ? (
        <div className="space-y-3">
          <Card variant="paper" className="space-y-3">
            <h2 className="font-display text-sm font-medium text-[var(--text-ink)]">
              Add benefit or kit for this event
            </h2>
            <form onSubmit={handleAddBenefit} className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                value={benefitLabel}
                onChange={(e) => setBenefitLabel(e.target.value)}
                placeholder="e.g. Lunch box, T-shirt (M/L)"
                className={`${inputClassName} sm:col-span-2`}
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  value={benefitQty}
                  onChange={(e) => setBenefitQty(e.target.value)}
                  aria-label="Quantity"
                  className={inputClassName}
                />
                <Button type="submit">Add</Button>
              </div>
            </form>
          </Card>

          {benefits.length === 0 ? (
            <EmptyState
              title="No benefits tracked yet"
              description="Add food, T-shirts, goodies, or travel allowance items to track distribution for this event."
            />
          ) : (
            <div className="space-y-2">
              {benefits.map((item) => {
                const pct = item.quantity > 0 ? Math.round((item.distributed / item.quantity) * 100) : 0;
                return (
                  <Card key={item.id} variant="paper" className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-display text-sm font-medium">{item.label}</p>
                        <p className="text-xs text-[var(--text-ash)]">
                          {item.distributed} / {item.quantity} distributed ({pct}%)
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => adjustDistributed(item.id, -1)}
                          aria-label={`Decrease ${item.label}`}
                          className="h-8 w-8 rounded-full border border-[var(--border-hairline)] text-sm font-medium hover:border-[var(--surface-obsidian)]"
                        >
                          −
                        </button>
                        <button
                          type="button"
                          onClick={() => adjustDistributed(item.id, 1)}
                          aria-label={`Increase ${item.label}`}
                          className="h-8 w-8 rounded-full bg-[var(--accent-volt)] text-sm font-semibold text-[var(--surface-obsidian)]"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-bone)]">
                      <div
                        className="h-full rounded-full bg-[var(--surface-obsidian)] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* PAYMENTS TAB */}
      {tab === "payments" ? (
        <div className="space-y-3">
          <Card variant="paper" className="border-[var(--accent-volt)] bg-[#DCFCE7] text-xs text-[var(--text-ink)]">
            Payment records only — no live payment gateway or automatic bank transfers are enabled yet.
          </Card>

          {paymentRows.length === 0 ? (
            <EmptyState
              title="No accepted volunteers for payment tracking"
              description="Accepted volunteers for this event will appear here automatically with their agreed pay and status."
            />
          ) : (
            <div className="space-y-2">
              {paymentRows.map((row) => (
                <Card key={row.workerId} variant="paper" className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-display text-sm font-medium text-[var(--text-ink)]">
                      {row.workerName}
                    </p>
                    <p className="text-xs text-[var(--text-ash)]">
                      {row.roleTitle} · ₹{row.amountInr} · Due: {row.dueDate}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={PAYMENT_TONE[row.status]}>{row.status}</Badge>
                    <select
                      value={row.status}
                      onChange={(e) =>
                        updatePaymentStatus(row.workerId, e.target.value as EventPaymentStatus)
                      }
                      aria-label={`Payment status for ${row.workerName}`}
                      className={`${inputClassName} w-auto py-1 text-xs`}
                    >
                      {PAYMENT_STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </AppShell>
  );
}
