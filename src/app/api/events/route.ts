import { NextResponse } from "next/server";
import { mapDbEventToLiveEvent, type RawDbEvent } from "@/lib/events/types";
import { createClient } from "@/lib/supabase/server";

export const revalidate = 30;

export async function GET() {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("events")
      .select(
        "id, title, category, description, city, pay_type, status, is_volunteer, apply_open_at, apply_close_at, dress_code, created_at, organisations(name, status), venues(name, city, map_url), positions(id, title, headcount, confirmed_count, pay_amount_inr), shifts(label, start_at, end_at), benefits(label)"
      )
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      return NextResponse.json({ events: [], error: error.message }, { status: 200 });
    }

    const events = (data ?? []).map((row) =>
      mapDbEventToLiveEvent(row as unknown as RawDbEvent)
    );

    // CDN caching keeps Supabase Free Tier egress low while staying near real-time.
    return NextResponse.json(
      { events },
      { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } }
    );
  } catch {
    return NextResponse.json({ events: [] }, { status: 200 });
  }
}
