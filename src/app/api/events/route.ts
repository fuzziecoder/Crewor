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
          "id, org_id, title, category, description, city, pay_type, status, is_volunteer, apply_open_at, apply_close_at, dress_code, cover_image_url, created_at, organisations(name, status), venues(name, city, map_url), positions(id, title, headcount, confirmed_count, male_headcount, female_headcount, pay_amount_inr), shifts(label, start_at, end_at), benefits(label)"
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
          "id, org_id, title, category, description, city, pay_type, status, is_volunteer, apply_open_at, apply_close_at, dress_code, created_at, organisations(name, status), venues(name, city, map_url), positions(id, title, headcount, confirmed_count, pay_amount_inr), shifts(label, start_at, end_at), benefits(label)"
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

    const eventIds = (data ?? []).map((r) => String(r.id));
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

      // Anonymous accepted counts + gender breakdown (zero PII exposed)
      try {
        const admin = createAdminClient();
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
        // Fallback silently if admin client or application_answers isn't available yet
      }
    }

    const events = (data ?? []).map((row) => {
      const id = String(row.id);
      return mapDbEventToLiveEvent({
        ...(row as unknown as RawDbEvent),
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
