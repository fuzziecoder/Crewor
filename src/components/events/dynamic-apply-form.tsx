"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, Button, Card, ErrorState, Field, inputClassName } from "@/components/ui/primitives";
import { BANNED_DOC_PATTERN } from "@/lib/forms/templates";

export interface ApplyFormField {
  id?: string;
  fieldKey: string;
  label: string;
  fieldType:
    | "text"
    | "textarea"
    | "number"
    | "select"
    | "multiselect"
    | "boolean"
    | "date"
    | "file"
    | "photo"
    | "phone";
  required: boolean;
  description?: string | null;
  placeholder?: string | null;
  reason?: string | null;
  options?: string[];
  maxFiles?: number;
}

const FALLBACK_FIELDS: ApplyFormField[] = [
  {
    fieldKey: "full_name",
    label: "Full Name",
    fieldType: "text",
    required: true,
    placeholder: "Enter your full name",
  },
  {
    fieldKey: "age",
    label: "Age (18+)",
    fieldType: "number",
    required: true,
    placeholder: "e.g. 22",
    description: "You must be 18 or older to apply.",
  },
  {
    fieldKey: "available_selected_shift",
    label: "I confirm I am available for all event dates and timings.",
    fieldType: "boolean",
    required: true,
  },
];

// Fields already stored on the user's Crewor profile — auto-filled & NOT re-asked on apply
const PROFILE_AUTOFILL_KEYS = new Set([
  "full_name",
  "age",
  "current_location",
  "phone_number",
  "email_address",
]);

export function DynamicApplyForm({
  eventId,
  eventTitle,
  fields,
  onClose,
  onSubmitted,
}: {
  eventId: string;
  eventTitle: string;
  fields: ApplyFormField[];
  onClose: () => void;
  onSubmitted: () => void;
}) {
  const configured = fields.length > 0 ? fields : FALLBACK_FIELDS;
  // Ask ONLY extra fields configured by the agency (skip basic profile details already saved on signup)
  const extraFields = configured.filter((f) => !PROFILE_AUTOFILL_KEYS.has(f.fieldKey));
  const activeFields =
    extraFields.length > 0
      ? extraFields
      : [
          {
            fieldKey: "available_selected_shift",
            label: "I confirm I am available for all event dates and timings.",
            fieldType: "boolean" as const,
            required: true,
          },
        ];
  const [step, setStep] = useState<"fill" | "review">("fill");
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [error, setError] = useState<string | null>(null);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  async function handlePhotoFiles(fieldKey: string, fileList: FileList | null, maxFiles: number) {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    setUploadingKey(fieldKey);
    try {
      const picked = Array.from(fileList).slice(0, maxFiles);
      const uploadedUrls: string[] = [];

      for (const file of picked) {
        if (BANNED_DOC_PATTERN.test(file.name)) {
          setError("Aadhaar and PAN documents are strictly not allowed on Crewor.");
          continue;
        }
        // Auto-convert to compact .webp in browser so real thumbnails render everywhere
        const bitmap = await createImageBitmap(file);
        const maxWidth = 900;
        const scale = Math.min(1, maxWidth / bitmap.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Could not process photo.");
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

        const webpBlob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/webp", 0.78)
        );
        if (!webpBlob) throw new Error("Could not convert photo to WebP.");

        const fd = new FormData();
        fd.append("file", new File([webpBlob], `photo-${Date.now()}.webp`, { type: "image/webp" }));
        const res = await fetch("/api/applications/upload", { method: "POST", body: fd });
        const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
        if (res.status === 401) {
          setNeedsSignIn(true);
          throw new Error("Please sign in to upload photos.");
        }
        if (!res.ok || !data.url) {
          throw new Error(data.error || "Could not upload photo.");
        }
        uploadedUrls.push(data.url);
      }

      if (uploadedUrls.length > 0) {
        setValue(fieldKey, uploadedUrls);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload photo.");
    } finally {
      setUploadingKey(null);
    }
  }

  function setValue(key: string, val: unknown) {
    setValues((prev) => ({ ...prev, [key]: val }));
  }

  function toggleMulti(key: string, option: string) {
    const current = Array.isArray(values[key]) ? (values[key] as string[]) : [];
    const next = current.includes(option)
      ? current.filter((o) => o !== option)
      : [...current, option];
    setValue(key, next);
  }

  function formatDisplay(f: ApplyFormField, raw: unknown): string {
    if (raw === undefined || raw === null || raw === "") return "—";
    if (f.fieldType === "boolean") return raw === true ? "Yes" : raw === false ? "No" : "—";
    if (Array.isArray(raw)) return raw.length > 0 ? raw.join(", ") : "—";
    return String(raw);
  }

  function validate(): string | null {
    for (const f of activeFields) {
      const v = values[f.fieldKey];
      const isEmpty =
        v === undefined ||
        v === null ||
        v === "" ||
        (Array.isArray(v) && v.length === 0);

      if (f.required && isEmpty) {
        return `Please complete "${f.label}".`;
      }
      if (f.fieldKey === "age" && !isEmpty) {
        const ageNum = Number(v);
        if (!Number.isFinite(ageNum) || ageNum < 18) {
          return "You must be 18 or older to apply on Crewor.";
        }
      }
      if (f.fieldType === "number" && !isEmpty && !Number.isFinite(Number(v))) {
        return `"${f.label}" must be a valid number.`;
      }
    }
    return null;
  }

  function handleContinueToReview(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const err = validate();
    if (err) {
      setError(err);
      return;
    }
    setStep("review");
  }

  async function handleConfirmSubmit() {
    setError(null);
    setNeedsSignIn(false);
    setSubmitting(true);
    try {
      const answers = activeFields.map((f) => ({
        fieldKey: f.fieldKey,
        fieldLabel: f.label,
        value: values[f.fieldKey] ?? null,
      }));

      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId, answers }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (res.status === 401) {
        setNeedsSignIn(true);
        setError("Please sign in to submit your application.");
        return;
      }

      if (!res.ok || !data.ok) {
        setError(data.error || "Could not submit your application. Please try again.");
        return;
      }

      onSubmitted();
    } catch {
      setError("Network error while submitting. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Apply to ${eventTitle}`}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
    >
      <div className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] bg-[var(--surface-canvas)] sm:rounded-[28px]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--surface-paper)] px-5 py-4">
          <div className="min-w-0">
            <Badge tone="mint">{step === "fill" ? "Step 1 of 2" : "Step 2 of 2 · Review"}</Badge>
            <h2 className="mt-1 truncate font-display text-lg font-medium text-[var(--text-ink)]">
              Apply: {eventTitle}
            </h2>
            <p className="text-xs text-[var(--text-ash)]">
              {step === "fill"
                ? `Complete the ${activeFields.length} requirement(s) requested by this organiser.`
                : "Review your answers before confirming submission."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close application form"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)] text-sm"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {error ? (
            <div className="mb-3 space-y-2">
              <ErrorState message={error} />
              {needsSignIn ? (
                <Link
                  href={`/login?next=/events/${encodeURIComponent(eventId)}`}
                  className="inline-flex rounded-full bg-[var(--surface-obsidian)] px-4 py-2 text-xs font-medium text-white"
                >
                  Sign in to continue →
                </Link>
              ) : null}
            </div>
          ) : null}

          {step === "fill" ? (
            <form id="dynamic-apply-form" onSubmit={handleContinueToReview} className="space-y-3.5">
              <div className="rounded-[12px] border border-[var(--border-hairline)] bg-[#E6F9D8]/60 px-3 py-2 text-[11px] text-[var(--text-ink)]">
                Name, age, city, email, and phone are auto-attached from your profile. Only the extra requirements below are needed.
              </div>
              {activeFields.map((f) => {
                const rawVal = values[f.fieldKey];
                const labelText = f.required ? `${f.label} *` : f.label;
                const hintText = [f.reason ? `Why requested: ${f.reason}` : "", f.description ?? ""]
                  .filter(Boolean)
                  .join(" · ");

                return (
                  <Field key={f.fieldKey} label={labelText} hint={hintText || undefined}>
                    {f.fieldType === "textarea" ? (
                      <textarea
                        rows={3}
                        value={typeof rawVal === "string" ? rawVal : ""}
                        onChange={(e) => setValue(f.fieldKey, e.target.value)}
                        placeholder={f.placeholder || `Enter ${f.label.toLowerCase()}`}
                        className={inputClassName}
                      />
                    ) : f.fieldType === "number" ? (
                      <input
                        type="number"
                        value={typeof rawVal === "string" || typeof rawVal === "number" ? String(rawVal) : ""}
                        onChange={(e) => setValue(f.fieldKey, e.target.value)}
                        placeholder={f.placeholder || "Enter a number"}
                        className={inputClassName}
                      />
                    ) : f.fieldType === "date" ? (
                      <input
                        type="date"
                        value={typeof rawVal === "string" ? rawVal : ""}
                        onChange={(e) => setValue(f.fieldKey, e.target.value)}
                        className={inputClassName}
                      />
                    ) : f.fieldType === "select" ? (
                      <select
                        value={typeof rawVal === "string" ? rawVal : ""}
                        onChange={(e) => setValue(f.fieldKey, e.target.value)}
                        className={inputClassName}
                      >
                        <option value="">Select an option</option>
                        {(f.options ?? []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : f.fieldType === "multiselect" ? (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {(f.options ?? []).map((opt) => {
                          const picked = Array.isArray(rawVal) && rawVal.includes(opt);
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => toggleMulti(f.fieldKey, opt)}
                              aria-pressed={picked}
                              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                                picked
                                  ? "border-[var(--surface-obsidian)] bg-[var(--surface-obsidian)] text-[var(--text-on-dark)]"
                                  : "border-[var(--border-hairline)] bg-[var(--surface-paper)] text-[var(--text-ink)]"
                              }`}
                            >
                              {picked ? `${opt} ✓` : opt}
                            </button>
                          );
                        })}
                      </div>
                    ) : f.fieldType === "boolean" ? (
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { label: "Yes", val: true },
                          { label: "No", val: false },
                        ].map((opt) => {
                          const active = rawVal === opt.val;
                          return (
                            <button
                              key={opt.label}
                              type="button"
                              onClick={() => setValue(f.fieldKey, opt.val)}
                              className={`rounded-[10px] border py-2 text-xs font-medium transition ${
                                active
                                  ? "border-[var(--surface-obsidian)] bg-[var(--surface-obsidian)] text-[var(--text-on-dark)]"
                                  : "border-[var(--border-hairline)] bg-[var(--surface-paper)] text-[var(--text-ink)]"
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    ) : f.fieldType === "photo" || f.fieldType === "file" ? (
                      <div className="space-y-2">
                        <input
                          type="file"
                          disabled={uploadingKey === f.fieldKey}
                          multiple={f.fieldType === "photo" && (f.maxFiles ?? 1) > 1}
                          accept={
                            f.fieldType === "photo"
                              ? "image/webp,image/jpeg,image/png"
                              : "application/pdf"
                          }
                          onChange={(e) => {
                            if (f.fieldType === "photo") {
                              void handlePhotoFiles(f.fieldKey, e.target.files, f.maxFiles ?? 1);
                            } else {
                              const files = Array.from(e.target.files ?? []).slice(0, f.maxFiles ?? 1);
                              setValue(
                                f.fieldKey,
                                files.map((file) => file.name)
                              );
                            }
                          }}
                          className={`${inputClassName} py-2 text-xs`}
                        />
                        {uploadingKey === f.fieldKey ? (
                          <p className="text-[11px] text-[var(--text-ash)]">
                            Converting to .webp &amp; uploading...
                          </p>
                        ) : null}
                        {Array.isArray(rawVal) && rawVal.length > 0 ? (
                          f.fieldType === "photo" ? (
                            <div className="flex flex-wrap gap-2">
                              {(rawVal as string[]).map((src, i) => (
                                <div
                                  key={`${f.fieldKey}-${i}`}
                                  className="h-16 w-16 overflow-hidden rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-bone)]"
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={src} alt={`Upload ${i + 1}`} className="h-full w-full object-cover" />
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-[11px] text-[var(--text-ash)]">
                              Selected: {(rawVal as string[]).join(", ")} (no Aadhaar/PAN allowed)
                            </p>
                          )
                        ) : null}
                      </div>
                    ) : (
                      <input
                        type={f.fieldType === "phone" ? "tel" : "text"}
                        value={typeof rawVal === "string" ? rawVal : ""}
                        onChange={(e) => setValue(f.fieldKey, e.target.value)}
                        placeholder={f.placeholder || `Enter ${f.label.toLowerCase()}`}
                        className={inputClassName}
                      />
                    )}
                  </Field>
                );
              })}
            </form>
          ) : (
            <Card variant="paper" className="space-y-2.5 text-xs">
              <p className="font-display text-sm font-medium">Confirm your details</p>
              {activeFields.map((f) => (
                <div
                  key={f.fieldKey}
                  className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-2 last:border-b-0 last:pb-0"
                >
                  <span className="text-[var(--text-ash)]">{f.label}</span>
                  <span className="text-right font-medium text-[var(--text-ink)]">
                    {formatDisplay(f, values[f.fieldKey])}
                  </span>
                </div>
              ))}
              <p className="pt-1 text-[11px] text-[var(--text-ash)]">
                Free to apply (₹0 fee). Phone numbers stay hidden until you are selected and explicitly consent.
              </p>
            </Card>
          )}
        </div>

        {/* Footer */}
        <div className="pb-safe flex gap-2 border-t border-[var(--border-hairline)] bg-[var(--surface-paper)] px-5 py-3">
          {step === "fill" ? (
            <>
              <Button type="button" variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" form="dynamic-apply-form" fullWidth>
                Review application →
              </Button>
            </>
          ) : (
            <>
              <Button type="button" variant="secondary" onClick={() => setStep("fill")} disabled={submitting}>
                ← Edit
              </Button>
              <Button
                type="button"
                variant="volt"
                fullWidth
                disabled={submitting}
                onClick={handleConfirmSubmit}
              >
                {submitting ? "Submitting..." : "Confirm & submit"}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
