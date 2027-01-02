"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApplicationFormBuilder } from "@/components/agency/form-builder";
import { AppShell } from "@/components/layout/app-shell";
import { CitySelect } from "@/components/ui/city-select";
import { Badge, Button, Card, ErrorState, Field, inputClassName } from "@/components/ui/primitives";
import { DRESS_CODE_PRESETS, type FormFieldConfig } from "@/lib/forms/templates";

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

const BENEFIT_OPTIONS = [
  "Meals provided",
  "Return cab",
  "Travel allowance",
  "Event T-shirt",
  "Certificate",
  "Refreshments",
  "VIP pass access",
] as const;

interface ShiftDraft {
  date: string;
  startTime: string;
  endTime: string;
}

interface LoadedEvent {
  id: string;
  title: string;
  category: string;
  city: string;
  description: string | null;
  cover_image_url?: string | null;
  dress_code: string | null;
  pay_type: string;
  status: "draft" | "published" | "closed";
  is_paused?: boolean;
  apply_open_at: string | null;
  apply_close_at: string | null;
  male_headcount?: number | null;
  female_headcount?: number | null;
  positions?: Array<{
    id: string;
    title: string;
    headcount: number;
    pay_amount_inr: number | null;
    gender_requirement?: string | null;
    gender_requirement_reason?: string | null;
  }>;
  benefits?: Array<{ label: string }>;
  shifts?: Array<{ label: string; start_at: string; end_at: string }>;
  form_fields?: FormFieldConfig[];
}

function toDatetimeLocal(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 16);
}

function isoToIstDateAndTime(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: "", time: "08:00" };
  const ist = new Date(d.getTime() + 5.5 * 3600000);
  return {
    date: ist.toISOString().slice(0, 10),
    time: ist.toISOString().slice(11, 16),
  };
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
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverNote, setCoverNote] = useState<string | null>(null);
  const [roleTitle, setRoleTitle] = useState("");
  const [headcount, setHeadcount] = useState("10");
  const [maleHeadcount, setMaleHeadcount] = useState("");
  const [femaleHeadcount, setFemaleHeadcount] = useState("");
  const [genderRequirement, setGenderRequirement] = useState("");
  const [genderRequirementReason, setGenderRequirementReason] = useState("");
  const [payType, setPayType] = useState("paid");
  const [payAmountInr, setPayAmountInr] = useState("");
  const [dressCode, setDressCode] = useState("");
  const [dressCodeMode, setDressCodeMode] = useState("");
  const [status, setStatus] = useState<"draft" | "published" | "closed">("draft");
  const [isPaused, setIsPaused] = useState(false);
  const [applyOpenAt, setApplyOpenAt] = useState("");
  const [applyCloseAt, setApplyCloseAt] = useState("");
  const [benefits, setBenefits] = useState<string[]>([]);
  const [shifts, setShifts] = useState<ShiftDraft[]>([
    { date: "", startTime: "08:00", endTime: "22:00" },
  ]);
  const [formFields, setFormFields] = useState<FormFieldConfig[]>([]);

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
        setCoverImageUrl(e.cover_image_url ?? "");
        setRoleTitle(pos?.title ?? "");
        setHeadcount(String(pos?.headcount ?? 10));
        setMaleHeadcount(
          e.male_headcount !== null && e.male_headcount !== undefined
            ? String(e.male_headcount)
            : ""
        );
        setFemaleHeadcount(
          e.female_headcount !== null && e.female_headcount !== undefined
            ? String(e.female_headcount)
            : ""
        );
        setGenderRequirement(pos?.gender_requirement ?? "");
        setGenderRequirementReason(pos?.gender_requirement_reason ?? "");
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
        setBenefits((e.benefits ?? []).map((b) => b.label));
        if (e.shifts && e.shifts.length > 0) {
          setShifts(
            e.shifts.map((s) => {
              const start = isoToIstDateAndTime(s.start_at);
              const end = isoToIstDateAndTime(s.end_at);
              return { date: start.date, startTime: start.time, endTime: end.time };
            })
          );
        }
        if (e.form_fields) {
          setFormFields(
            e.form_fields.map((f, idx) => ({
              ...f,
              group: f.isCustom ? "Custom Questions" : "Personal Information",
              displayOrder: f.displayOrder ?? idx,
            }))
          );
        }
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

  function toggleBenefit(label: string) {
    setBenefits((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  }

  function addNextDayShift() {
    const last = shifts[shifts.length - 1] ?? { date: "", startTime: "08:00", endTime: "22:00" };
    let nextDate = "";
    if (last.date) {
      const d = new Date(`${last.date}T00:00:00`);
      if (!Number.isNaN(d.getTime())) {
        d.setDate(d.getDate() + 1);
        nextDate = d.toISOString().slice(0, 10);
      }
    }
    setShifts((prev) => [
      ...prev,
      { date: nextDate, startTime: last.startTime || "08:00", endTime: last.endTime || "22:00" },
    ]);
  }

  function updateShift(idx: number, key: keyof ShiftDraft, value: string) {
    setShifts((prev) => prev.map((row, i) => (i === idx ? { ...row, [key]: value } : row)));
  }

  function removeShift(idx: number) {
    setShifts((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleCoverFileChange(file: File | null) {
    if (!file) return;
    setError(null);
    setCoverNote(null);
    setUploadingCover(true);
    try {
      const bitmap = await createImageBitmap(file);
      const maxWidth = 1200;
      const scale = Math.min(1, maxWidth / bitmap.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not initialize image converter.");
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      const webpBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/webp", 0.8)
      );
      if (!webpBlob) throw new Error("Could not convert image to WebP.");

      const fd = new FormData();
      fd.append("file", new File([webpBlob], "event-cover.webp", { type: "image/webp" }));
      const res = await fetch("/api/agency/events/cover", { method: "POST", body: fd });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || "Could not upload cover image.");

      setCoverImageUrl(data.url);
      setCoverNote(`Converted to WebP (${Math.round(webpBlob.size / 1024)} KB)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not process image.");
    } finally {
      setUploadingCover(false);
    }
  }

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
          coverImageUrl: coverImageUrl.trim() || null,
          roleTitle: roleTitle || undefined,
          headcount: Number(headcount),
          maleHeadcount: maleHeadcount ? Number(maleHeadcount) : null,
          femaleHeadcount: femaleHeadcount ? Number(femaleHeadcount) : null,
          genderRequirement: genderRequirement || null,
          genderRequirementReason: genderRequirement ? genderRequirementReason || null : null,
          payType,
          payAmountInr: payType === "paid" || payType === "stipend" ? Number(payAmountInr || 0) : null,
          dressCode: dressCode || null,
          status: overrides?.status ?? status,
          isPaused: overrides?.isPaused ?? isPaused,
          applyOpenAt: applyOpenAt || null,
          applyCloseAt: applyCloseAt || null,
          benefits,
          shifts: shifts.filter((s) => s.date && s.startTime && s.endTime),
          formFields,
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
      subtitle="Update details, multi-day shifts, benefits, application requirements, or delete this event."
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

          {/* 1. Basic details */}
          <Card variant="paper" className="space-y-3.5 p-5">
            <h2 className="font-display text-base font-medium text-[var(--text-ink)]">Basic details</h2>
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
              <Field label="Pay type">
                <select value={payType} onChange={(e) => setPayType(e.target.value)} className={inputClassName}>
                  {PAY_TYPES.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>
              </Field>
              <div className="sm:col-span-2">
                <Field label="About this event">
                  <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClassName} />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field
                  label="Event cover image (optional — auto-converts to .webp)"
                  hint="Upload from device or paste a URL. Leave blank for a clean text-only feed card."
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-4 py-2 text-xs font-medium text-[var(--text-ink)] transition hover:border-[var(--surface-obsidian)]">
                        {uploadingCover ? "Converting to .webp..." : "Upload new image"}
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingCover}
                          className="hidden"
                          onChange={(e) => void handleCoverFileChange(e.target.files?.[0] ?? null)}
                        />
                      </label>
                      {coverNote ? <Badge tone="mint">{coverNote}</Badge> : null}
                      {coverImageUrl ? (
                        <button
                          type="button"
                          onClick={() => {
                            setCoverImageUrl("");
                            setCoverNote(null);
                          }}
                          className="text-xs text-[var(--text-ash)] underline"
                        >
                          Remove image
                        </button>
                      ) : null}
                    </div>
                    <input
                      type="url"
                      value={coverImageUrl.startsWith("data:") ? "" : coverImageUrl}
                      onChange={(e) => {
                        setCoverImageUrl(e.target.value);
                        setCoverNote(null);
                      }}
                      placeholder="https://.../event-cover.webp"
                      className={inputClassName}
                    />
                    {coverImageUrl ? (
                      <div className="relative h-36 w-full overflow-hidden rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-bone)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={coverImageUrl}
                          alt="Event cover preview"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : null}
                  </div>
                </Field>
              </div>
            </div>
          </Card>

          {/* 2. Role, pay & multi-day shift */}
          <Card variant="paper" className="space-y-3.5 p-5">
            <h2 className="font-display text-base font-medium text-[var(--text-ink)]">Role, pay &amp; shift</h2>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Role title">
                <input value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} className={inputClassName} />
              </Field>
              <Field label="Headcount (spots)">
                <input type="number" min={1} value={headcount} onChange={(e) => setHeadcount(e.target.value)} className={inputClassName} />
              </Field>
              <Field label="Male spots (optional)" hint="Requires stated reason below">
                <input type="number" min={0} value={maleHeadcount} onChange={(e) => setMaleHeadcount(e.target.value)} placeholder="e.g. 5" className={inputClassName} />
              </Field>
              <Field label="Female spots (optional)" hint="Requires stated reason below">
                <input type="number" min={0} value={femaleHeadcount} onChange={(e) => setFemaleHeadcount(e.target.value)} placeholder="e.g. 5" className={inputClassName} />
              </Field>
              {payType === "paid" || payType === "stipend" ? (
                <Field label="Pay amount (INR)">
                  <input type="number" min={1} value={payAmountInr} onChange={(e) => setPayAmountInr(e.target.value)} className={inputClassName} />
                </Field>
              ) : null}
              <Field label="Dress code (optional)">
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
            </div>

            <div className="space-y-2.5 pt-2">
              {shifts.map((s, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-3 rounded-[12px] bg-[var(--surface-bone)] p-3 sm:grid-cols-3"
                >
                  <Field label={`Day ${idx + 1} date`}>
                    <input type="date" value={s.date} onChange={(e) => updateShift(idx, "date", e.target.value)} className={inputClassName} />
                  </Field>
                  <Field label="Start time">
                    <input type="time" value={s.startTime} onChange={(e) => updateShift(idx, "startTime", e.target.value)} className={inputClassName} />
                  </Field>
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <Field label="End time">
                        <input type="time" value={s.endTime} onChange={(e) => updateShift(idx, "endTime", e.target.value)} className={inputClassName} />
                      </Field>
                    </div>
                    {shifts.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => removeShift(idx)}
                        aria-label={`Remove day ${idx + 1}`}
                        className="mb-1 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-2.5 py-2 text-xs text-red-700"
                      >
                        ✕
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={addNextDayShift}
                className="inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-ink)] hover:border-[var(--surface-obsidian)]"
              >
                + Add another day (2-day, 3-day+)
              </button>
            </div>
          </Card>

          {/* 3. Benefits & application window */}
          <Card variant="paper" className="space-y-4 p-5">
            <h2 className="font-display text-base font-medium text-[var(--text-ink)]">
              Benefits &amp; application window
            </h2>
            <div className="flex flex-wrap gap-2">
              {BENEFIT_OPTIONS.map((label) => {
                const active = benefits.includes(label);
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => toggleBenefit(label)}
                    aria-pressed={active}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? "border-[var(--surface-obsidian)] bg-[var(--surface-obsidian)] text-[var(--text-on-dark)]"
                        : "border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-ink)]"
                    }`}
                  >
                    {active ? `${label} ✓` : label}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <Field label="Applications open (optional)">
                <input type="datetime-local" value={applyOpenAt} onChange={(e) => setApplyOpenAt(e.target.value)} className={inputClassName} />
              </Field>
              <Field label="Applications close (optional)">
                <input type="datetime-local" value={applyCloseAt} onChange={(e) => setApplyCloseAt(e.target.value)} className={inputClassName} />
              </Field>
              <Field label="Gender requirement (optional)" hint="Only if the role genuinely requires it">
                <select value={genderRequirement} onChange={(e) => setGenderRequirement(e.target.value)} className={inputClassName}>
                  <option value="">No preference (open to all)</option>
                  <option value="female">Female only</option>
                  <option value="male">Male only</option>
                </select>
              </Field>
              {genderRequirement ? (
                <Field label="Stated reason (required)">
                  <input value={genderRequirementReason} onChange={(e) => setGenderRequirementReason(e.target.value)} placeholder="e.g. Women-only changing room attendant" className={inputClassName} />
                </Field>
              ) : null}
            </div>
          </Card>

          {/* 4. Volunteer Application Requirements */}
          <ApplicationFormBuilder fields={formFields} onChange={setFormFields} />

          <div className="flex justify-end">
            <Button disabled={saving} onClick={() => saveChanges()} className="px-8">
              {saving ? "Saving..." : "Save all changes"}
            </Button>
          </div>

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
