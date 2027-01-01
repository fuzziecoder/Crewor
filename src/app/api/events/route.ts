import { NextResponse } from "next/server";
import { mapDbEventToLiveEvent, type RawDbEvent } from "@/lib/events/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = await createClient();
    let { data, error } = await supabase
      .from("events")
      .select(
        "id, title, category, description, city, pay_type, status, is_volunteer, apply_open_at, apply_close_at, dress_code, cover_image_url, created_at, organisations(name, status), venues(name, city, map_url), positions(id, title, headcount, confirmed_count, pay_amount_inr), shifts(label, start_at, end_at), benefits(label)"
      )
      .eq("status", "published")
      .order("created_at", { ascending: false });

    // Graceful fallback if cover_image_url migration isn't applied yet
    if (error && /cover_image_url/i.test(error.message)) {
      const retry = await supabase
        .from("events")
        .select(
          "id, title, category, description, city, pay_type, status, is_volunteer, apply_open_at, apply_close_at, dress_code, created_at, organisations(name, status), venues(name, city, map_url), positions(id, title, headcount, confirmed_count, pay_amount_inr), shifts(label, start_at, end_at), benefits(label)"
        )
        .eq("status", "published")
        .order("created_at", { ascending: false });
      data = retry.data as typeof data;
      error = retry.error;
    }

    if (error) {
      return NextResponse.json({ events: [], error: error.message }, { status: 200 });
    }

    // Aggregate ONLY anonymous accepted/selected counts per event (zero PII exposed)
    const acceptedCounts = new Map<string, number>();
    const eventIds = (data ?? []).map((r) => String(r.id));
    if (eventIds.length > 0) {
      try {
        const admin = createAdminClient();
        const { data: appRows } = await admin
          .from("applications")
          .select("event_id")
          .in("event_id", eventIds)
          .eq("status", "selected");
        for (const a of appRows ?? []) {
          const eid = String(a.event_id);
          acceptedCounts.set(eid, (acceptedCounts.get(eid) ?? 0) + 1);
        }
      } catch {
        // Fallback silently to positions.confirmed_count if admin client isn't configured
      }
    }

    const events = (data ?? []).map((row) =>
      mapDbEventToLiveEvent({
        ...(row as unknown as RawDbEvent),
        accepted_count: acceptedCounts.get(String(row.id)) ?? 0,
      })
    );

    return NextResponse.json({ events }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ events: [] }, { status: 200 });
  }
}
