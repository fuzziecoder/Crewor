"use client";

import { useState } from "react";
import { Badge, Button, Card, Field, inputClassName } from "@/components/ui/primitives";
import {
  APPLICATION_FORM_TEMPLATES,
  BANNED_DOC_PATTERN,
  DEFAULT_APPLICATION_FIELDS,
  buildFieldsFromTemplate,
  type FormFieldConfig,
  type FormFieldGroup,
  type FormFieldType,
} from "@/lib/forms/templates";

const FIELD_GROUPS: FormFieldGroup[] = [
  "Personal Information",
  "Education & Skills",
  "Physical Information",
  "Documents & Photographs",
  "Availability",
];

const CUSTOM_TYPE_OPTIONS: Array<{ value: FormFieldType; label: string }> = [
  { value: "text", label: "Short text" },
  { value: "textarea", label: "Long text" },
  { value: "number", label: "Number" },
  { value: "select", label: "Single-select dropdown" },
  { value: "multiselect", label: "Multiple-select options" },
  { value: "boolean", label: "Yes / No" },
  { value: "date", label: "Date" },
  { value: "file", label: "File upload (PDF)" },
  { value: "photo", label: "Photograph upload" },
];

export function ApplicationFormBuilder({
  fields,
  onChange,
}: {
  fields: FormFieldConfig[];
  onChange: (next: FormFieldConfig[]) => void;
}) {
  const [showPreview, setShowPreview] = useState(false);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customError, setCustomError] = useState<string | null>(null);

  const [cLabel, setCLabel] = useState("");
  const [cDesc, setCDesc] = useState("");
  const [cType, setCType] = useState<FormFieldType>("text");
  const [cRequired, setCRequired] = useState(true);
  const [cPlaceholder, setCPlaceholder] = useState("");
  const [cOptions, setCOptions] = useState("");

  function hasField(key: string) {
    return fields.some((f) => f.fieldKey === key);
  }

  function applyTemplate(templateId: string) {
    onChange(buildFieldsFromTemplate(templateId));
  }

  function toggleDefaultField(key: string) {
    if (hasField(key)) {
      const next = fields
        .filter((f) => f.fieldKey !== key)
        .map((f, idx) => ({ ...f, displayOrder: idx }));
      onChange(next);
    } else {
      const def = DEFAULT_APPLICATION_FIELDS.find((f) => f.fieldKey === key);
      if (!def) return;
      onChange([...fields, { ...def, displayOrder: fields.length }]);
    }
  }

  function toggleRequired(key: string) {
    onChange(
      fields.map((f) => (f.fieldKey === key ? { ...f, required: !f.required } : f))
    );
  }

  function moveField(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= fields.length) return;
    const copy = [...fields];
    const [item] = copy.splice(index, 1);
    if (!item) return;
    copy.splice(target, 0, item);
    onChange(copy.map((f, idx) => ({ ...f, displayOrder: idx })));
  }

  function removeField(key: string) {
    onChange(
      fields
        .filter((f) => f.fieldKey !== key)
        .map((f, idx) => ({ ...f, displayOrder: idx }))
    );
  }

  function handleAddCustomQuestion() {
    setCustomError(null);
    const trimmed = cLabel.trim();
    if (trimmed.length < 3) {
      setCustomError("Enter a question title (at least 3 characters).");
      return;
    }
    if (BANNED_DOC_PATTERN.test(trimmed)) {
      setCustomError("Aadhaar and PAN questions or uploads are not allowed on Crewor.");
      return;
    }
    const needsOptions = cType === "select" || cType === "multiselect";
    const parsedOptions = needsOptions
      ? cOptions
          .split(",")
          .map((o) => o.trim())
          .filter(Boolean)
      : undefined;
    if (needsOptions && (!parsedOptions || parsedOptions.length < 2)) {
      setCustomError("Add at least two comma-separated options.");
      return;
    }

    const key = `custom_${trimmed.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 28)}_${Date.now().toString(36).slice(-4)}`;
    onChange([
      ...fields,
      {
        fieldKey: key,
        label: trimmed,
        group: "Custom Questions",
        fieldType: cType,
        required: cRequired,
        description: cDesc.trim() || undefined,
        placeholder: cPlaceholder.trim() || undefined,
        options: parsedOptions,
        maxFiles: cType === "photo" ? 3 : cType === "file" ? 1 : undefined,
        displayOrder: fields.length,
        isCustom: true,
      },
    ]);

    setCLabel("");
    setCDesc("");
    setCType("text");
    setCRequired(true);
    setCPlaceholder("");
    setCOptions("");
    setShowCustomForm(false);
  }

  return (
    <Card variant="paper" className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-medium text-[var(--text-ink)]">
            Volunteer Application Requirements
          </h2>
          <p className="text-xs text-[var(--text-ash)]">
            Choose the information volunteers must provide when applying for this event. Only the selected fields will appear in the volunteer application form.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowPreview((v) => !v)}
          className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-ink)] hover:border-[var(--surface-obsidian)]"
        >
          {showPreview ? "Hide preview" : `Preview form (${fields.length})`}
        </button>
      </div>

      {/* Ready-made templates */}
      <div className="space-y-2">
        <p className="text-xs font-medium text-[var(--text-ink)]">Quick templates</p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {APPLICATION_FORM_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => applyTemplate(tpl.id)}
              className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-canvas)] p-3 text-left transition hover:border-[var(--surface-obsidian)]"
            >
              <p className="font-display text-xs font-medium text-[var(--text-ink)]">{tpl.name}</p>
              <p className="mt-0.5 text-[11px] text-[var(--text-ash)]">{tpl.subtitle}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Default field groups */}
      <div className="space-y-3">
        {FIELD_GROUPS.map((group) => {
          const groupFields = DEFAULT_APPLICATION_FIELDS.filter((f) => f.group === group);
          return (
            <div key={group} className="space-y-1.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-ash)]">
                {group}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {groupFields.map((f) => {
                  const active = hasField(f.fieldKey);
                  return (
                    <button
                      key={f.fieldKey}
                      type="button"
                      onClick={() => toggleDefaultField(f.fieldKey)}
                      aria-pressed={active}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                        active
                          ? "border-[var(--surface-obsidian)] bg-[var(--surface-obsidian)] text-[var(--text-on-dark)]"
                          : "border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-ink)] hover:border-[var(--surface-obsidian)]/40"
                      }`}
                    >
                      {active ? `${f.label} ✓` : f.label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Custom question builder */}
      <div className="space-y-2 border-t border-[var(--border-hairline)] pt-3">
        {!showCustomForm ? (
          <Button
            type="button"
            variant="secondary"
            onClick={() => setShowCustomForm(true)}
          >
            + Add Custom Question
          </Button>
        ) : (
          <div className="space-y-3 rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-canvas)] p-3.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[var(--text-ink)]">New custom question</p>
              <button
                type="button"
                onClick={() => setShowCustomForm(false)}
                className="text-xs text-[var(--text-ash)] underline"
              >
                Cancel
              </button>
            </div>
            {customError ? (
              <p className="text-xs font-medium text-red-700">{customError}</p>
            ) : null}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <Field label="Question title">
                <input
                  value={cLabel}
                  onChange={(e) => setCLabel(e.target.value)}
                  placeholder="e.g. Worked at a wedding before?"
                  className={inputClassName}
                />
              </Field>
              <Field label="Question type">
                <select
                  value={cType}
                  onChange={(e) => setCType(e.target.value as FormFieldType)}
                  className={inputClassName}
                >
                  {CUSTOM_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <Field label="Description (optional)">
                <input
                  value={cDesc}
                  onChange={(e) => setCDesc(e.target.value)}
                  placeholder="Helper note for volunteers"
                  className={inputClassName}
                />
              </Field>
              <Field label="Placeholder (optional)">
                <input
                  value={cPlaceholder}
                  onChange={(e) => setCPlaceholder(e.target.value)}
                  placeholder="Placeholder text"
                  className={inputClassName}
                />
              </Field>
            </div>
            {cType === "select" || cType === "multiselect" ? (
              <Field label="Answer options (comma-separated)">
                <input
                  value={cOptions}
                  onChange={(e) => setCOptions(e.target.value)}
                  placeholder="Tamil, English, Hindi, Telugu"
                  className={inputClassName}
                />
              </Field>
            ) : null}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs text-[var(--text-ink)]">
                <input
                  type="checkbox"
                  checked={cRequired}
                  onChange={(e) => setCRequired(e.target.checked)}
                  className="h-4 w-4 accent-[var(--surface-obsidian)]"
                />
                Required question
              </label>
              <Button type="button" onClick={handleAddCustomQuestion}>
                Add question
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Selected order & required toggles */}
      {fields.length > 0 ? (
        <div className="space-y-2 border-t border-[var(--border-hairline)] pt-3">
          <p className="text-xs font-medium text-[var(--text-ink)]">
            Configured fields ({fields.length}) — reorder or mark required
          </p>
          <div className="space-y-1.5">
            {fields.map((f, idx) => (
              <div
                key={f.fieldKey}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3 py-2 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <span className="font-medium text-[var(--text-ink)]">
                    {idx + 1}. {f.label}
                  </span>{" "}
                  <span className="text-[11px] text-[var(--text-ash)]">
                    ({f.fieldType}{f.isCustom ? ", custom" : ""})
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleRequired(f.fieldKey)}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      f.required
                        ? "bg-[#DCFCE7] text-[var(--text-ink)]"
                        : "border border-[var(--border-hairline)] text-[var(--text-ash)]"
                    }`}
                  >
                    {f.required ? "Required" : "Optional"}
                  </button>
                  <button
                    type="button"
                    onClick={() => moveField(idx, -1)}
                    disabled={idx === 0}
                    aria-label="Move up"
                    className="rounded border border-[var(--border-hairline)] px-1.5 py-0.5 disabled:opacity-40"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => moveField(idx, 1)}
                    disabled={idx === fields.length - 1}
                    aria-label="Move down"
                    className="rounded border border-[var(--border-hairline)] px-1.5 py-0.5 disabled:opacity-40"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => removeField(f.fieldKey)}
                    aria-label={`Remove ${f.label}`}
                    className="rounded border border-[var(--border-hairline)] px-1.5 py-0.5 text-red-700"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Live Preview */}
      {showPreview ? (
        <div className="space-y-3 rounded-[16px] border border-[var(--surface-obsidian)]/20 bg-[var(--surface-bone)] p-4">
          <div className="flex items-center justify-between">
            <p className="font-display text-sm font-medium">Volunteer Form Preview</p>
            <Badge tone="mint">Live preview</Badge>
          </div>
          {fields.length === 0 ? (
            <p className="text-xs text-[var(--text-ash)]">Select fields or pick a template above.</p>
          ) : (
            <div className="space-y-2.5">
              {fields.map((f) => (
                <div key={f.fieldKey} className="space-y-1 text-xs">
                  <p className="font-medium text-[var(--text-ink)]">
                    {f.label} {f.required ? <span className="text-red-600">*</span> : null}
                  </p>
                  {f.reason ? (
                    <p className="text-[11px] text-[var(--text-ash)]">Why requested: {f.reason}</p>
                  ) : null}
                  <div className="rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-3 py-2 text-[var(--text-ash)]">
                    {f.fieldType === "photo"
                      ? `Upload up to ${f.maxFiles ?? 1} recent photo(s)`
                      : f.fieldType === "file"
                      ? "Upload PDF document (max 5 MB)"
                      : f.fieldType === "boolean"
                      ? "Yes / No"
                      : f.fieldType === "select" || f.fieldType === "multiselect"
                      ? (f.options ?? []).join(" · ") || "Dropdown options"
                      : f.placeholder || `Enter ${f.label.toLowerCase()}`}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </Card>
  );
}
