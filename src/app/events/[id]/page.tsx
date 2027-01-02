import Link from "next/link";
import { notFound } from "next/navigation";
import { EventDetailClient } from "@/components/events/event-detail-client";
import type { ApplyFormField } from "@/components/events/dynamic-apply-form";
import { mapDbEventToLiveEvent, type RawDbEvent } from "@/lib/events/types";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data }, { data: fieldRows }, { data: authData }] = await Promise.all([
    supabase
      .from("events")
      .select(
        "id, org_id, title, category, description, city, pay_type, status, is_volunteer, apply_open_at, apply_close_at, dress_code, cover_image_url, created_at, organisations(name, status), venues(name, city, map_url), positions(id, title, headcount, confirmed_count, pay_amount_inr), shifts(label, start_at, end_at), benefits(label)"
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("event_form_fields")
      .select(
        "id, field_key, label, field_type, required, description, placeholder, reason, options, display_order, validation_config"
      )
      .eq("event_id", id)
      .order("display_order", { ascending: true }),
    supabase.auth.getUser(),
  ]);

  if (!data) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-3 px-6 text-center">
        <h1 className="font-display text-xl font-medium">Event not found</h1>
        <p className="text-xs text-[var(--text-ash)]">
          This event may have been closed or removed by the organiser.
        </p>
        <Link
          href="/events"
          className="rounded-full bg-[var(--surface-obsidian)] px-5 py-2.5 text-xs font-medium text-white"
        >
          Back to events
        </Link>
      </main>
    );
  }

  let applicationStatus: string | null = null;
  if (authData.user) {
    const { data: existingApp } = await supabase
      .from("applications")
      .select("id, status")
      .eq("event_id", id)
      .eq("worker_id", authData.user.id)
      .maybeSingle();
    applicationStatus = existingApp?.status ? String(existingApp.status) : null;
  }

  const formFields: ApplyFormField[] = (fieldRows ?? []).map((f) => {
    const vcfg = (f.validation_config as { maxFiles?: number } | null) ?? {};
    return {
      id: String(f.id),
      fieldKey: String(f.field_key),
      label: String(f.label),
      fieldType: String(f.field_type) as ApplyFormField["fieldType"],
      required: Boolean(f.required),
      description: f.description ? String(f.description) : null,
      placeholder: f.placeholder ? String(f.placeholder) : null,
      reason: f.reason ? String(f.reason) : null,
      options: Array.isArray(f.options) ? f.options.map(String) : [],
      maxFiles: vcfg.maxFiles,
    };
  });

  const event = mapDbEventToLiveEvent(data as unknown as RawDbEvent);
  if (!event.id) notFound();

  return (
    <EventDetailClient
      event={event}
      formFields={formFields}
      alreadyApplied={Boolean(applicationStatus)}
      applicationStatus={applicationStatus}
    />
  );
}
