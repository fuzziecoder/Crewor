import { NextResponse } from "next/server";
import { mapDbEventToLiveEvent, type RawDbEvent } from "@/lib/events/types";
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

    const events = (data ?? []).map((row) =>
      mapDbEventToLiveEvent(row as unknown as RawDbEvent)
    );

    return NextResponse.json({ events }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ events: [] }, { status: 200 });
  }
}
