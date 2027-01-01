"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { ApplicationFormBuilder } from "@/components/agency/form-builder";
import { CitySelect } from "@/components/ui/city-select";
import { Badge, Button, Card, ErrorState, Field, inputClassName } from "@/components/ui/primitives";
import { parseWhatsAppPost, type ParsedWhatsAppPost } from "@/lib/ai/parse-whatsapp";
import { SAMPLE_WHATSAPP_POST } from "@/lib/data/demo-data";
import {
  DRESS_CODE_PRESETS,
  buildFieldsFromTemplate,
  type FormFieldConfig,
} from "@/lib/forms/templates";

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

type CreateTab = "manual" | "whatsapp";

export default function NewEventPage() {
  const router = useRouter();
  const [tab, setTab] = useState<CreateTab>("whatsapp");

  // Manual form state
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]["value"]>("weddings");
  const [city, setCity] = useState("");
  const [venueName, setVenueName] = useState("");
  const [mapUrl, setMapUrl] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [headcount, setHeadcount] = useState("10");
  const [maleHeadcount, setMaleHeadcount] = useState("");
  const [femaleHeadcount, setFemaleHeadcount] = useState("");
  const [payType, setPayType] = useState<(typeof PAY_TYPES)[number]["value"]>("paid");
  const [payAmountInr, setPayAmountInr] = useState("");
  const [shiftDate, setShiftDate] = useState("");
  const [shiftStartTime, setShiftStartTime] = useState("08:00");
  const [shiftEndTime, setShiftEndTime] = useState("22:00");
  const [extraShifts, setExtraShifts] = useState<
    Array<{ date: string; startTime: string; endTime: string }>
  >([]);
  const [dressCode, setDressCode] = useState("");
  const [dressCodeMode, setDressCodeMode] = useState<string>("");
  const [formFields, setFormFields] = useState<FormFieldConfig[]>(() =>
    buildFieldsFromTemplate("general")
  );
  const [benefits, setBenefits] = useState<string[]>(["Meals provided"]);
  const [applyOpenAt, setApplyOpenAt] = useState("");
  const [applyCloseAt, setApplyCloseAt] = useState("");
  const [description, setDescription] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverNote, setCoverNote] = useState<string | null>(null);
  const [isVolunteer, setIsVolunteer] = useState(false);
  const [genderRequirement, setGenderRequirement] = useState("");
  const [genderRequirementReason, setGenderRequirementReason] = useState("");
  const [sourceWhatsappText, setSourceWhatsappText] = useState("");

  // WhatsApp parser state
  const [rawText, setRawText] = useState(SAMPLE_WHATSAPP_POST);
  const [parsed, setParsed] = useState<ParsedWhatsAppPost | null>(null);

  // Submission state
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const needsPayAmount = payType === "paid" || payType === "stipend";

  function toggleBenefit(label: string) {
    setBenefits((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  }

  function handleExtract() {
    setError(null);
    setSuccessMsg(null);
    setParsed(parseWhatsAppPost(rawText));
  }

  function handleUseExtracted() {
    if (!parsed) return;
    const firstLine = rawText.split(/\r?\n/)[0]?.replace(/^urgent!?\s*/i, "").trim() ?? "";
    if (firstLine.length >= 3) setTitle(firstLine.slice(0, 120));
    if (parsed.category) {
      const matched = CATEGORIES.find((c) => c.value === parsed.category);
      if (matched) setCategory(matched.value);
    }
    if (parsed.city) setCity(parsed.city);
    if (parsed.headcount) setHeadcount(String(parsed.headcount));
    if (parsed.payAmountInr) {
      setPayType("paid");
      setPayAmountInr(String(parsed.payAmountInr));
    }
    setSourceWhatsappText(rawText);
    setDescription(rawText);
    setTab("manual");
  }

  function addNextDayShift() {
    const last =
      extraShifts.length > 0
        ? extraShifts[extraShifts.length - 1]!
        : { date: shiftDate, startTime: shiftStartTime, endTime: shiftEndTime };
    let nextDate = "";
    if (last.date) {
      const d = new Date(`${last.date}T00:00:00`);
      if (!Number.isNaN(d.getTime())) {
        d.setDate(d.getDate() + 1);
        nextDate = d.toISOString().slice(0, 10);
      }
    }
    setExtraShifts((prev) => [
      ...prev,
      {
        date: nextDate,
        startTime: last.startTime || "08:00",
        endTime: last.endTime || "22:00",
      },
    ]);
  }

  function updateExtraShift(
    index: number,
    key: "date" | "startTime" | "endTime",
    value: string
  ) {
    setExtraShifts((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [key]: value } : row))
    );
  }

  function removeExtraShift(index: number) {
    setExtraShifts((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleCoverFileChange(file: File | null) {
    if (!file) return;
    setError(null);
    setCoverNote(null);
    setUploadingCover(true);
    try {
      // Auto-convert any uploaded image (JPG/PNG/HEIC/WebP) to compressed .webp in the browser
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
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Could not upload cover image.");
      }
      setCoverImageUrl(data.url);
      setCoverNote(`Converted to WebP (${Math.round(webpBlob.size / 1024)} KB)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not process image.");
    } finally {
      setUploadingCover(false);
    }
  }

  async function submitEvent(publish: boolean) {
    setError(null);
    setSuccessMsg(null);
    setSaving(true);
    try {
      const res = await fetch("/api/agency/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          city,
          venueName,
          mapUrl,
          roleTitle,
          headcount: Number(headcount),
          maleHeadcount: maleHeadcount ? Number(maleHeadcount) : null,
          femaleHeadcount: femaleHeadcount ? Number(femaleHeadcount) : null,
          payType,
          payAmountInr: needsPayAmount ? Number(payAmountInr || 0) : null,
          shiftDate,
          shiftStartTime,
          shiftEndTime,
          shifts: [
            ...(shiftDate && shiftStartTime && shiftEndTime
              ? [{ date: shiftDate, startTime: shiftStartTime, endTime: shiftEndTime }]
              : []),
            ...extraShifts.filter((s) => s.date && s.startTime && s.endTime),
          ],
          dressCode,
          benefits,
          formFields,
          applyOpenAt,
          applyCloseAt,
          description,
          coverImageUrl: coverImageUrl.trim() || undefined,
          isVolunteer,
          genderRequirement,
          genderRequirementReason,
          sourceWhatsappText,
          publish,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        message?: string;
        redirectTo?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not save event. Please check your details.");
        return;
      }
      setSuccessMsg(data.message ?? "Event saved.");
      setTimeout(() => {
        router.replace(data.redirectTo ?? "/agency/events");
        router.refresh();
      }, 900);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      role="agency"
      rightSlot={
        <Link
          href="/agency/events"
          className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-ink)]"
        >
          ← Back to Events
        </Link>
      }
    >
      <div className="mb-1 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-medium tracking-tight text-[var(--text-ink)]">
            Create event
          </h1>
          <p className="text-xs text-[var(--text-ash)]">
            Add event details manually or extract from a WhatsApp post. Nothing auto-publishes.
          </p>
        </div>

        {/* Mode toggle: Manual entry vs WhatsApp import */}
        <div
          role="tablist"
          aria-label="Event creation mode"
          className="grid w-full grid-cols-2 gap-1 rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-1 sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "whatsapp"}
            onClick={() => setTab("whatsapp")}
            className={`rounded-[10px] px-4 py-2 text-xs font-medium whitespace-nowrap transition ${
              tab === "whatsapp"
                ? "bg-[var(--surface-obsidian)] text-[var(--text-on-dark)]"
                : "text-[var(--text-ash)] hover:text-[var(--text-ink)]"
            }`}
          >
            WhatsApp import
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "manual"}
            onClick={() => setTab("manual")}
            className={`rounded-[10px] px-4 py-2 text-xs font-medium whitespace-nowrap transition ${
              tab === "manual"
                ? "bg-[var(--surface-obsidian)] text-[var(--text-on-dark)]"
                : "text-[var(--text-ash)] hover:text-[var(--text-ink)]"
            }`}
          >
            Manual entry
          </button>
        </div>
      </div>

      {error ? <ErrorState message={error} /> : null}
      {successMsg ? (
        <Card
          variant="paper"
          className="border-[var(--accent-mint)] bg-[var(--accent-mint-soft)] text-xs font-medium text-[var(--text-ink)]"
        >
          {successMsg}
        </Card>
      ) : null}

      {tab === "manual" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitEvent(true);
          }}
          className="space-y-4"
        >
          {/* 1. Basic details */}
          <Card variant="paper" className="space-y-4 p-5">
            <h2 className="font-display text-base font-medium text-[var(--text-ink)]">
              Basic details
            </h2>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Event title">
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Grand South Indian Wedding Catering"
                    className={inputClassName}
                  />
                </Field>
              </div>

              <Field label="Category">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as typeof category)}
                  className={inputClassName}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Pay type">
                <select
                  value={payType}
                  onChange={(e) => setPayType(e.target.value as typeof payType)}
                  className={inputClassName}
                >
                  {PAY_TYPES.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </Field>

              <div className="sm:col-span-2">
                <Field label="About this event" hint="Shown directly on the volunteer feed card and event detail page">
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Write a brief overview about the event, expectations, and crew duties..."
                    className={inputClassName}
                  />
                </Field>
              </div>

              <div className="sm:col-span-2 space-y-2">
                <Field
                  label="Event cover image (optional — auto-converts to .webp)"
                  hint="Upload directly from device or paste a URL. Leave blank for a clean text-only feed card."
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-4 py-2 text-xs font-medium text-[var(--text-ink)] transition hover:border-[var(--surface-obsidian)]">
                        {uploadingCover ? "Converting to .webp..." : "Upload from device"}
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingCover}
                          className="hidden"
                          onChange={(e) => void handleCoverFileChange(e.target.files?.[0] ?? null)}
                        />
                      </label>
                      {coverNote ? (
                        <Badge tone="mint">{coverNote}</Badge>
                      ) : null}
                      {coverImageUrl ? (
                        <button
                          type="button"
                          onClick={() => {
                            setCoverImageUrl("");
                            setCoverNote(null);
                          }}
                          className="text-xs text-[var(--text-ash)] underline"
                        >
                          Remove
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
                      <div className="relative h-32 w-full overflow-hidden rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-bone)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={coverImageUrl}
                          alt="Cover preview"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : null}
                  </div>
                </Field>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[var(--text-ink)]">
              <input
                type="checkbox"
                checked={isVolunteer}
                onChange={(e) => setIsVolunteer(e.target.checked)}
                className="h-4 w-4 accent-[var(--surface-obsidian)]"
              />
              <span>Mark as Volunteer / NGO / For Cause event</span>
            </label>
          </Card>

          {/* 2. Venue & Location */}
          <Card variant="paper" className="space-y-4 p-5">
            <h2 className="font-display text-base font-medium text-[var(--text-ink)]">
              Venue & location
            </h2>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <Field label="City">
                <CitySelect
                  required
                  value={city}
                  onChange={setCity}
                  placeholder="Select city"
                  ariaLabel="Event city"
                />
              </Field>

              <Field label="Venue name">
                <input
                  required
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  placeholder="e.g. ITC Grand Chola, Guindy"
                  className={inputClassName}
                />
              </Field>

              <div className="sm:col-span-2">
                <Field label="Google Maps link">
                  <input
                    required
                    type="url"
                    value={mapUrl}
                    onChange={(e) => setMapUrl(e.target.value)}
                    placeholder="https://maps.google.com/?q=..."
                    className={inputClassName}
                  />
                </Field>
              </div>
            </div>
          </Card>

          {/* 3. Role, Pay & Shift */}
          <Card variant="paper" className="space-y-4 p-5">
            <h2 className="font-display text-base font-medium text-[var(--text-ink)]">
              Role, pay & shift
            </h2>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Role title">
                <input
                  required
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  placeholder="e.g. Banquet Service Crew"
                  className={inputClassName}
                />
              </Field>

              <Field label="Headcount (spots)">
                <input
                  required
                  type="number"
                  min={1}
                  max={2000}
                  value={headcount}
                  onChange={(e) => setHeadcount(e.target.value)}
                  className={inputClassName}
                />
              </Field>

              <Field label="Male spots (optional)" hint="Requires stated reason below">
                <input
                  type="number"
                  min={0}
                  max={2000}
                  value={maleHeadcount}
                  onChange={(e) => setMaleHeadcount(e.target.value)}
                  placeholder="e.g. 5"
                  className={inputClassName}
                />
              </Field>

              <Field label="Female spots (optional)" hint="Requires stated reason below">
                <input
                  type="number"
                  min={0}
                  max={2000}
                  value={femaleHeadcount}
                  onChange={(e) => setFemaleHeadcount(e.target.value)}
                  placeholder="e.g. 5"
                  className={inputClassName}
                />
              </Field>

              {needsPayAmount ? (
                <Field label="Pay amount (INR)">
                  <input
                    required
                    type="number"
                    min={1}
                    max={500000}
                    value={payAmountInr}
                    onChange={(e) => setPayAmountInr(e.target.value)}
                    placeholder="e.g. 1200"
                    className={inputClassName}
                  />
                </Field>
              ) : null}

              <Field label="Day 1 date">
                <input
                  type="date"
                  value={shiftDate}
                  onChange={(e) => setShiftDate(e.target.value)}
                  className={inputClassName}
                />
              </Field>

              <Field label="Start time">
                <input
                  type="time"
                  value={shiftStartTime}
                  onChange={(e) => setShiftStartTime(e.target.value)}
                  className={inputClassName}
                />
              </Field>

              <Field label="End time">
                <input
                  type="time"
                  value={shiftEndTime}
                  onChange={(e) => setShiftEndTime(e.target.value)}
                  className={inputClassName}
                />
              </Field>

              {extraShifts.map((s, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-3 rounded-[12px] bg-[var(--surface-bone)] p-3 sm:col-span-2 sm:grid-cols-3 lg:col-span-3"
                >
                  <Field label={`Day ${idx + 2} date`}>
                    <input
                      type="date"
                      value={s.date}
                      onChange={(e) => updateExtraShift(idx, "date", e.target.value)}
                      className={inputClassName}
                    />
                  </Field>
                  <Field label="Start time">
                    <input
                      type="time"
                      value={s.startTime}
                      onChange={(e) => updateExtraShift(idx, "startTime", e.target.value)}
                      className={inputClassName}
                    />
                  </Field>
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <Field label="End time">
                        <input
                          type="time"
                          value={s.endTime}
                          onChange={(e) => updateExtraShift(idx, "endTime", e.target.value)}
                          className={inputClassName}
                        />
                      </Field>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeExtraShift(idx)}
                      aria-label={`Remove day ${idx + 2}`}
                      className="mb-1 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-2.5 py-2 text-xs text-red-700"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}

              <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2 lg:col-span-3">
                <button
                  type="button"
                  onClick={addNextDayShift}
                  className="inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-ink)] transition hover:border-[var(--surface-obsidian)]"
                >
                  + Add another day (2-day, 3-day+)
                </button>
                <span className="text-[11px] text-[var(--text-ash)]">
                  {extraShifts.length + 1} day{extraShifts.length > 0 ? "s" : ""} configured
                </span>
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <Field label="Dress code (optional)">
                  <div className="space-y-2">
                    <select
                      value={dressCodeMode}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDressCodeMode(val);
                        if (val !== "custom") {
                          setDressCode(val);
                        }
                      }}
                      className={inputClassName}
                    >
                      <option value="">No specific dress code</option>
                      {DRESS_CODE_PRESETS.map((preset) => (
                        <option key={preset} value={preset}>
                          {preset}
                        </option>
                      ))}
                      <option value="custom">Custom dress code...</option>
                    </select>
                    {dressCodeMode === "custom" ? (
                      <input
                        value={dressCode}
                        onChange={(e) => setDressCode(e.target.value)}
                        placeholder="Enter custom dress code"
                        className={inputClassName}
                      />
                    ) : null}
                  </div>
                </Field>
              </div>
            </div>
          </Card>

          {/* 4. Benefits & Rules */}
          <Card variant="paper" className="space-y-4 p-5">
            <h2 className="font-display text-base font-medium text-[var(--text-ink)]">
              Benefits & application window
            </h2>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[var(--text-ink)]">Benefits</p>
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
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <Field label="Applications open (optional)">
                <input
                  type="datetime-local"
                  value={applyOpenAt}
                  onChange={(e) => setApplyOpenAt(e.target.value)}
                  className={inputClassName}
                />
              </Field>
              <Field label="Applications close (optional)">
                <input
                  type="datetime-local"
                  value={applyCloseAt}
                  onChange={(e) => setApplyCloseAt(e.target.value)}
                  className={inputClassName}
                />
              </Field>

              <Field label="Gender requirement (optional)" hint="Only if the role genuinely requires it">
                <select
                  value={genderRequirement}
                  onChange={(e) => setGenderRequirement(e.target.value)}
                  className={inputClassName}
                >
                  <option value="">No preference (open to all)</option>
                  <option value="female">Female only</option>
                  <option value="male">Male only</option>
                </select>
              </Field>

              {genderRequirement ? (
                <Field label="Stated reason (required)">
                  <input
                    required
                    value={genderRequirementReason}
                    onChange={(e) => setGenderRequirementReason(e.target.value)}
                    placeholder="e.g. Women-only changing room attendant"
                    className={inputClassName}
                  />
                </Field>
              ) : null}
            </div>
          </Card>

          {/* 5. Volunteer Application Requirements (Dynamic Form Builder) */}
          <ApplicationFormBuilder fields={formFields} onChange={setFormFields} />

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              disabled={saving}
              onClick={() => submitEvent(false)}
              className="sm:px-6"
            >
              {saving ? "Saving..." : "Save as draft"}
            </Button>
            <Button
              type="submit"
              variant="volt"
              disabled={saving}
              className="sm:px-8"
            >
              {saving ? "Submitting..." : "Publish event"}
            </Button>
          </div>

          <p className="text-center text-[11px] text-[var(--text-ash)] sm:text-right">
            Unverified agencies automatically save as Draft until verified by an admin.
          </p>
        </form>
      ) : (
        <div className="space-y-4">
          <Card variant="paper" className="space-y-3 p-5">
            <Field label="WhatsApp requirement">
              <textarea
                rows={6}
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
            <Card variant="glass" className="space-y-3 p-5 text-xs">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Review extracted fields</p>
                <Badge tone="pink">Draft only</Badge>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-[10px] bg-[var(--surface-paper)] p-2.5">
                  <p className="text-[var(--text-ash)]">Category</p>
                  <p className="font-medium">{parsed.category ?? "Missing"}</p>
                </div>
                <div className="rounded-[10px] bg-[var(--surface-paper)] p-2.5">
                  <p className="text-[var(--text-ash)]">City</p>
                  <p className="font-medium">{parsed.city ?? "Missing"}</p>
                </div>
                <div className="rounded-[10px] bg-[var(--surface-paper)] p-2.5">
                  <p className="text-[var(--text-ash)]">Headcount</p>
                  <p className="font-medium">{parsed.headcount ?? "Missing"}</p>
                </div>
                <div className="rounded-[10px] bg-[var(--surface-paper)] p-2.5">
                  <p className="text-[var(--text-ash)]">Pay (INR)</p>
                  <p className="font-medium">
                    {parsed.payAmountInr ? `₹${parsed.payAmountInr}` : "Missing"}
                  </p>
                </div>
              </div>

              {parsed.missingFields.length > 0 ? (
                <div className="rounded-[12px] border border-emerald-200 bg-[#DCFCE7] p-3">
                  <p className="font-medium text-emerald-950">Flagged missing fields</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {parsed.missingFields.map((field) => (
                      <Badge key={field} tone="neutral">
                        {field}
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : null}

              <Button fullWidth variant="volt" onClick={handleUseExtracted}>
                Fill manual form & review →
              </Button>
            </Card>
          ) : null}
        </div>
      )}
    </AppShell>
  );
}
