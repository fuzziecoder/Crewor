// Supabase Edge Function: parse-whatsapp-post
// Extracts structured fields from a pasted WhatsApp requirement, flags missing fields,
// and NEVER auto-publishes.

import "jsr:@supabase/functions-js/edge-runtime.d.ts";

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const body = (await req.json()) as { text?: string };
    const text = (body.text ?? "").trim();
    if (!text) {
      return new Response(JSON.stringify({ error: "Missing WhatsApp post text" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const headcountMatch = text.match(/\b(\d{1,3})\s*(?:boys|girls|crew|staff|volunteers|promoters|waiters|hosts|members|pax)\b/i);
    const payMatch = text.match(/(?:₹|rs\.?|inr)\s*([\d,]{3,6})/i);
    const mapMatch = text.match(/https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|www\.google\.com\/maps|maps\.google\.com)\S*/i);
    const shiftMatch = text.match(/(\d{1,2}(?::\d{2})?\s*(?:am|pm)\s*(?:to|-|–)\s*\d{1,2}(?::\d{2})?\s*(?:am|pm))/i);

    const parsed = {
      title: text.split(/\r?\n/)[0]?.trim().slice(0, 90) ?? null,
      headcount: headcountMatch ? Number(headcountMatch[1]) : null,
      payAmountInr: payMatch ? Number(payMatch[1].replace(/,/g, "")) : null,
      mapUrl: mapMatch ? mapMatch[0] : null,
      shiftHint: shiftMatch ? shiftMatch[1] : null,
      autoPublishBlocked: true,
    };

    const missingFields: string[] = [];
    if (!parsed.headcount) missingFields.push("headcount");
    if (!parsed.payAmountInr) missingFields.push("pay_amount_inr");
    if (!parsed.mapUrl) missingFields.push("map_url");
    if (!parsed.shiftHint) missingFields.push("shift_time");

    return new Response(JSON.stringify({ ...parsed, missingFields }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Parse error" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});
