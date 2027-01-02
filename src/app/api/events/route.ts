import { NextResponse } from "next/server";
import { mapDbEventToLiveEvent, type RawDbEvent } from "@/lib/events/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = await createClient();
    const [{ data: authData }, initialResult] = await Promise.all([
      supabase.auth.getUser(),
      supabase
        .from("events")
        .select(
          "id, org_id, title, category, description, city, pay_type, status, is_volunteer, apply_open_at, apply_close_at, dress_code, cover_image_url, created_at, venues(name, city, map_url, lat, lng), positions(id, title, headcount, confirmed_count, male_headcount, female_headcount, pay_amount_inr), shifts(label, start_at, end_at), benefits(label)"
        )
        .eq("status", "published")
        .order("created_at", { ascending: false }),
    ]);

    let { data, error } = initialResult;

    // Graceful fallback if optional columns haven't been migrated yet
    if (error && /(cover_image_url|male_headcount|female_headcount)/i.test(error.message)) {
      const retry = await supabase
        .from("events")
        .select(
          "id, org_id, title, category, description, city, pay_type, status, is_volunteer, apply_open_at, apply_close_at, dress_code, created_at, venues(name, city, map_url, lat, lng), positions(id, title, headcount, confirmed_count, pay_amount_inr), shifts(label, start_at, end_at), benefits(label)"
        )
        .eq("status", "published")
        .order("created_at", { ascending: false });
      data = retry.data as typeof data;
      error = retry.error;
    }

    if (error) {
      return NextResponse.json({ events: [], error: error.message }, { status: 200 });
    }

    const acceptedCounts = new Map<string, number>();
    const maleCounts = new Map<string, number>();
    const femaleCounts = new Map<string, number>();
    const userStatusByEvent = new Map<string, string>();
    const orgInfoById = new Map<string, { name: string; handle: string | null; status: string }>();

    const eventIds = (data ?? []).map((r) => String(r.id));
    const orgIds = Array.from(
      new Set((data ?? []).map((r) => (r.org_id ? String(r.org_id) : "")).filter(Boolean))
    );

    if (eventIds.length > 0) {
      // Signed-in user's own application statuses per event
      if (authData.user) {
        const { data: myApps } = await supabase
          .from("applications")
          .select("event_id, status")
          .eq("worker_id", authData.user.id)
          .in("event_id", eventIds);
        for (const a of myApps ?? []) {
          userStatusByEvent.set(String(a.event_id), String(a.status));
        }
      }

      // Public agency display name/handle + anonymous accepted counts (ZERO private user PII)
      try {
        const admin = createAdminClient();
        if (orgIds.length > 0) {
          let { data: orgRows, error: orgErr } = await admin
            .from("organisations")
            .select("id, name, handle, status")
            .in("id", orgIds);
          if (orgErr && /handle/i.test(orgErr.message)) {
            const fallback = await admin
              .from("organisations")
              .select("id, name, status")
              .in("id", orgIds);
            orgRows = fallback.data as typeof orgRows;
            orgErr = fallback.error;
          }
          if (!orgErr) {
            for (const o of orgRows ?? []) {
              orgInfoById.set(String(o.id), {
                name: String(o.name),
                handle: (o as { handle?: string | null }).handle ?? null,
                status: String(o.status),
              });
            }
          }
        }

        const { data: appRows } = await admin
          .from("applications")
          .select("id, event_id, status")
          .in("event_id", eventIds)
          .in("status", ["selected", "confirmed", "accepted"]);

        const acceptedAppIds: string[] = [];
        const appEventMap = new Map<string, string>();
        for (const a of appRows ?? []) {
          const eid = String(a.event_id);
          const aid = String(a.id);
          acceptedCounts.set(eid, (acceptedCounts.get(eid) ?? 0) + 1);
          acceptedAppIds.push(aid);
          appEventMap.set(aid, eid);
        }

        if (acceptedAppIds.length > 0) {
          const { data: ansRows } = await admin
            .from("application_answers")
            .select("application_id, answer_value")
            .in("application_id", acceptedAppIds)
            .eq("field_key", "gender");

          for (const ans of ansRows ?? []) {
            const eid = appEventMap.get(String(ans.application_id));
            if (!eid) continue;
            const raw = String(ans.answer_value ?? "").toLowerCase();
            if (raw.includes("female")) {
              femaleCounts.set(eid, (femaleCounts.get(eid) ?? 0) + 1);
            } else if (raw.includes("male")) {
              maleCounts.set(eid, (maleCounts.get(eid) ?? 0) + 1);
            }
          }
        }
      } catch {
        // Fallback silently if admin client isn't available
      }
    }

    const events = (data ?? []).map((row) => {
      const id = String(row.id);
      const oid = row.org_id ? String(row.org_id) : "";
      const orgInfo = oid ? orgInfoById.get(oid) : undefined;
      return mapDbEventToLiveEvent({
        ...(row as unknown as RawDbEvent),
        organisations: orgInfo ?? null,
        accepted_count: acceptedCounts.get(id) ?? 0,
        male_accepted: maleCounts.get(id) ?? 0,
        female_accepted: femaleCounts.get(id) ?? 0,
        user_status: userStatusByEvent.get(id) ?? null,
      });
    });

    return NextResponse.json({ events }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ events: [] }, { status: 200 });
  }
}
