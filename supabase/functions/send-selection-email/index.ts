// Supabase Edge Function: send-selection-email
// Sends one transactional email per recipient via Resend (never exposes recipients to each other).

import "jsr:@supabase/functions-js/edge-runtime.d.ts";

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  const apiKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("EMAIL_FROM") ?? "Crewor <no-reply@crewor.in>";
  if (!apiKey) {
    return new Response(JSON.stringify({ error: "RESEND_API_KEY missing" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { recipients, subject, html } = (await req.json()) as {
    recipients?: string[];
    subject?: string;
    html?: string;
  };

  if (!recipients?.length || !subject || !html) {
    return new Response(JSON.stringify({ error: "Missing recipients, subject, or html" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const unique = Array.from(new Set(recipients.map((r) => r.trim().toLowerCase()).filter(Boolean)));
  const results = [];

  for (const to of unique) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [to], subject, html }),
    });
    results.push({ to, ok: res.ok, status: res.status });
  }

  return new Response(JSON.stringify({ sent: results.length, results }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});
