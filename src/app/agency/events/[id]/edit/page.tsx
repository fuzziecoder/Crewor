"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { CitySelect } from "@/components/ui/city-select";
import { Badge, Button, Card, ErrorState, Field, inputClassName } from "@/components/ui/primitives";
import { DRESS_CODE_PRESETS } from "@/lib/forms/templates";

const CATEGORIES = [
  { value: "weddings", label: "Weddings" },
  { value: "tech", label: "Tech" },
  { value: "concerts", label: "Concerts" },
  { value: "corporate", label: "Corporate" },
  { value: "catering", label: "Catering" },
  { value: "promotions", label: "Promotions" },
  { value: "sports", label: "Sports" },
  { value: "community", label: "Community / NGO" },
] as const;

const PAY_TYPES = [
  { value: "paid", label: "Paid" },
  { value: "stipend", label: "Stipend" },
  { value: "unpaid", label: "Unpaid" },
  { value: "benefit_only", label: "Benefit only" },
] as const;

interface LoadedEvent {
  id: string;
  title: string;
  category: string;
  city: string;
  description: string | null;
  dress_code: string | null;
  pay_type: string;
  status: "draft" | "published" | "closed";
  is_paused?: boolean;
  apply_open_at: string | null;
  apply_close_at: string | null;
  positions?: Array<{ id: string; title: string; headcount: number; pay_amount_inr: number | null }>;
}

function toDatetimeLocal(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 16);
}

export default function EditAgencyEventPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const eventId = params.id;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("weddings");
  const [city, setCity] = useState("");
  const [description, setDescription] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [headcount, setHeadcount] = useState("10");
  const [payType, setPayType] = useState("paid");
  const [payAmountInr, setPayAmountInr] = useState("");
  const [dressCode, setDressCode] = useState("");
  const [dressCodeMode, setDressCodeMode] = useState("");
  const [status, setStatus] = useState<"draft" | "published" | "closed">("draft");
  const [isPaused, setIsPaused] = useState(false);
  const [applyOpenAt, setApplyOpenAt] = useState("");
  const [applyCloseAt, setApplyCloseAt] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/agency/events/${encodeURIComponent(eventId)}`, { cache: "no-store" })
      .then(async (res) => {
        const data = (await res.json()) as { event?: LoadedEvent; error?: string };
        if (!res.ok || !data.event) {
          throw new Error(data.error || "Could not load event.");
        }
        if (cancelled) return;
        const e = data.event;
        const pos = e.positions?.[0];
        setTitle(e.title);
        setCategory(e.category);
        setCity(e.city);
        setDescription(e.description ?? "");
        setRoleTitle(pos?.title ?? "");
        setHeadcount(String(pos?.headcount ?? 10));
        setPayType(e.pay_type);
        setPayAmountInr(pos?.pay_amount_inr ? String(pos.pay_amount_inr) : "");
        const dc = e.dress_code ?? "";
        setDressCode(dc);
        setDressCodeMode(
          DRESS_CODE_PRESETS.includes(dc as (typeof DRESS_CODE_PRESETS)[number])
            ? dc
            : dc
            ? "custom"
            : ""
        );
        setStatus(e.status);
        setIsPaused(Boolean(e.is_paused));
        setApplyOpenAt(toDatetimeLocal(e.apply_open_at));
        setApplyCloseAt(toDatetimeLocal(e.apply_close_at));
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load event.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  async function saveChanges(overrides?: Partial<{ status: "draft" | "published" | "closed"; isPaused: boolean }>) {
    setError(null);
    setSuccessMsg(null);
    setSaving(true);
    try {
      const res = await fetch(`/api/agency/events/${encodeURIComponent(eventId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          city,
          description,
          roleTitle: roleTitle || undefined,
          headcount: Number(headcount),
          payType,
          payAmountInr: payType === "paid" || payType === "stipend" ? Number(payAmountInr || 0) : null,
          dressCode: dressCode || null,
          status: overrides?.status ?? status,
          isPaused: overrides?.isPaused ?? isPaused,
          applyOpenAt: applyOpenAt || null,
          applyCloseAt: applyCloseAt || null,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not update event.");
        return;
      }
      if (overrides?.status) setStatus(overrides.status);
      if (overrides?.isPaused !== undefined) setIsPaused(overrides.isPaused);
      setSuccessMsg("Event updated successfully.");
    } catch {
      setError("Network error while saving.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/agency/events/${encodeURIComponent(eventId)}`, {
        method: "DELETE",
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not delete event.");
        setDeleting(false);
        return;
      }
      router.push("/agency/events");
      router.refresh();
    } catch {
      setError("Network error while deleting.");
      setDeleting(false);
    }
  }

  return (
    <AppShell
      role="agency"
      title="Edit Event"
      subtitle="Update details, pause applications, close, or delete this event."
      rightSlot={
        <Link
          href={`/agency/events/${eventId}`}
          className="inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-ink)]"
        >
          ← Back
        </Link>
      }
    >
      {loading ? (
        <Card variant="paper" className="py-8 text-center text-xs text-[var(--text-ash)]">
          Loading event...
        </Card>
      ) : (
        <div className="space-y-4">
          {error ? <ErrorState message={error} /> : null}
          {successMsg ? (
            <Card variant="paper" className="border-[var(--accent-volt)] bg-[#DCFCE7] py-2.5 text-xs text-[var(--text-ink)]">
              {successMsg}
            </Card>
          ) : null}

          <Card variant="dark" className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge tone={status === "published" ? "mint" : status === "closed" ? "pink" : "lime"}>
                {status}
              </Badge>
              {isPaused ? <Badge tone="pink">Paused</Badge> : null}
            </div>
            <div className="flex flex-wrap gap-2">
              {status !== "published" ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveChanges({ status: "published" })}
                  className="rounded-full bg-[var(--accent-volt)] px-3.5 py-1.5 text-xs font-semibold text-[var(--surface-obsidian)]"
                >
                  Publish live
                </button>
              ) : null}
              <button
                type="button"
                disabled={saving}
                onClick={() => saveChanges({ isPaused: !isPaused })}
                className="rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white"
              >
                {isPaused ? "Resume" : "Pause"}
              </button>
              {status !== "closed" ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveChanges({ status: "closed" })}
                  className="rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white"
                >
                  Close event
                </button>
              ) : null}
            </div>
          </Card>

          <Card variant="paper" className="space-y-3.5 p-5">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <Field label="Event title">
                <input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClassName} />
              </Field>
              <Field label="Category">
                <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClassName}>
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="City">
                <CitySelect value={city} onChange={setCity} placeholder="Select city" ariaLabel="Event city" />
              </Field>
              <Field label="Role title">
                <input value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} className={inputClassName} />
              </Field>
              <Field label="Headcount (spots)">
                <input type="number" min={1} value={headcount} onChange={(e) => setHeadcount(e.target.value)} className={inputClassName} />
              </Field>
              <Field label="Pay type">
                <select value={payType} onChange={(e) => setPayType(e.target.value)} className={inputClassName}>
                  {PAY_TYPES.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>
              </Field>
              {payType === "paid" || payType === "stipend" ? (
                <Field label="Pay amount (INR)">
                  <input type="number" min={1} value={payAmountInr} onChange={(e) => setPayAmountInr(e.target.value)} className={inputClassName} />
                </Field>
              ) : null}
              <Field label="Dress code">
                <div className="space-y-2">
                  <select
                    value={dressCodeMode}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDressCodeMode(val);
                      if (val !== "custom") setDressCode(val);
                    }}
                    className={inputClassName}
                  >
                    <option value="">No specific dress code</option>
                    {DRESS_CODE_PRESETS.map((preset) => (
                      <option key={preset} value={preset}>{preset}</option>
                    ))}
                    <option value="custom">Custom dress code...</option>
                  </select>
                  {dressCodeMode === "custom" ? (
                    <input value={dressCode} onChange={(e) => setDressCode(e.target.value)} placeholder="Enter custom dress code" className={inputClassName} />
                  ) : null}
                </div>
              </Field>
              <Field label="Applications open">
                <input type="datetime-local" value={applyOpenAt} onChange={(e) => setApplyOpenAt(e.target.value)} className={inputClassName} />
              </Field>
              <Field label="Applications close">
                <input type="datetime-local" value={applyCloseAt} onChange={(e) => setApplyCloseAt(e.target.value)} className={inputClassName} />
              </Field>
            </div>
            <Field label="Description">
              <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClassName} />
            </Field>
            <div className="flex justify-end">
              <Button disabled={saving} onClick={() => saveChanges()}>
                {saving ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </Card>

          {/* Danger zone: Delete */}
          <Card variant="paper" className="space-y-2 border-red-200 p-5">
            <p className="text-sm font-medium text-red-700">Delete event</p>
            <p className="text-xs text-[var(--text-ash)]">
              Permanently removes this event and its positions/shifts. This cannot be undone.
            </p>
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex rounded-full border border-red-300 px-4 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
              >
                Delete event
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDelete}
                  className="rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {deleting ? "Deleting..." : "Confirm delete"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-full border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium"
                >
                  Cancel
                </button>
              </div>
            )}
          </Card>
        </div>
      )}
    </AppShell>
  );
}
