export type ParsedEventCategory =
  | "tech"
  | "weddings"
  | "catering"
  | "corporate"
  | "promotions"
  | "concerts"
  | "sports"
  | "community";

export interface ParsedWhatsAppPost {
  title: string | null;
  category: ParsedEventCategory | null;
  city: string | null;
  roleTitle: string | null;
  headcount: number | null;
  payAmountInr: number | null;
  payType: "paid" | "stipend" | "unpaid" | "benefit_only" | null;
  dateHint: string | null;
  shiftHint: string | null;
  dressCode: string | null;
  mapUrl: string | null;
  benefits: string[];
  missingFields: string[];
  autoPublishBlocked: true;
}

const KNOWN_CITIES = [
  "Chennai",
  "Bengaluru",
  "Bangalore",
  "Mumbai",
  "Delhi",
  "Hyderabad",
  "Pune",
  "Kochi",
  "Coimbatore",
  "Kolkata",
  "Jaipur",
];

function detectCategory(text: string): ParsedEventCategory | null {
  const lower = text.toLowerCase();
  if (/wedding|sangeet|reception|marriage|bridal/.test(lower)) return "weddings";
  if (/catering|banquet|waiter|buffet|service crew/.test(lower)) return "catering";
  if (/concert|music|festival|dj|stage/.test(lower)) return "concerts";
  if (/tech|hackathon|conference|summit|dev/.test(lower)) return "tech";
  if (/corporate|expo|seminar|registration desk/.test(lower)) return "corporate";
  if (/promo|promotion|sampling|mall|brand/.test(lower)) return "promotions";
  if (/sport|marathon|cricket|match|stadium/.test(lower)) return "sports";
  if (/volunteer|clean-?up|food drive|ride for a cause|ngo/.test(lower)) return "community";
  return null;
}

/**
 * Deterministic parser for WhatsApp staffing posts.
 * Always flags missing fields and NEVER auto-publishes.
 */
export function parseWhatsAppPost(rawText: string): ParsedWhatsAppPost {
  const text = rawText.trim();
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  const title = lines[0]?.slice(0, 90) ?? null;
  const category = detectCategory(text);

  const cityMatch = KNOWN_CITIES.find((c) =>
    new RegExp(`\\b${c}\\b`, "i").test(text)
  );
  const city = cityMatch === "Bangalore" ? "Bengaluru" : cityMatch ?? null;

  const headcountMatch = text.match(/\b(\d{1,3})\s*(?:boys|girls|crew|staff|volunteers|promoters|waiters|hosts|members|pax|needed|req|required)\b/i);
  const headcount = headcountMatch ? Number(headcountMatch[1]) : null;

  const payMatch = text.match(/(?:₹|rs\.?|inr)\s*([\d,]{3,6})/i);
  const payAmountInr = payMatch ? Number(payMatch[1]!.replace(/,/g, "")) : null;

  let payType: ParsedWhatsAppPost["payType"] = null;
  if (payAmountInr && payAmountInr > 0) {
    payType = /stipend/i.test(text) ? "stipend" : "paid";
  } else if (/unpaid|volunteer/i.test(text)) {
    payType = /certificate|food|t-?shirt|goodies/i.test(text) ? "benefit_only" : "unpaid";
  } else if (/stipend/i.test(text)) {
    payType = "stipend";
  }

  const roleMatch = text.match(/role\s*[:\-]\s*(.+)/i) ?? text.match(/(waiters|service crew|promoters|volunteers|registration|ushers|bouncers|hosts)/i);
  const roleTitle = roleMatch ? roleMatch[1]!.trim().slice(0, 60) : null;

  const dateMatch = text.match(/(?:date\s*[:\-]\s*)?(\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?:\s+\d{4})?|\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i);
  const dateHint = dateMatch ? dateMatch[1]!.trim() : null;

  const shiftMatch = text.match(/(\d{1,2}(?::\d{2})?\s*(?:am|pm)\s*(?:to|-|–)\s*\d{1,2}(?::\d{2})?\s*(?:am|pm))/i);
  const shiftHint = shiftMatch ? shiftMatch[1]!.trim() : null;

  const dressMatch = text.match(/(?:dress\s*code|attire|uniform)\s*[:\-]\s*(.+)/i);
  const dressCode = dressMatch ? dressMatch[1]!.trim().slice(0, 80) : null;

  const mapMatch = text.match(/https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|www\.google\.com\/maps|maps\.google\.com)\S*/i);
  const mapUrl = mapMatch ? mapMatch[0] : null;

  const benefits: string[] = [];
  if (/food|meal|dinner|lunch|breakfast/i.test(text)) benefits.push("Meals");
  if (/travel|cab|transport|conveyance/i.test(text)) benefits.push("Transport");
  if (/t-?shirt|tee/i.test(text)) benefits.push("T-shirt");
  if (/certificate/i.test(text)) benefits.push("Certificate");
  if (/goodies|kit/i.test(text)) benefits.push("Goodies");

  const missingFields: string[] = [];
  if (!title) missingFields.push("title");
  if (!category) missingFields.push("category");
  if (!city) missingFields.push("city");
  if (!roleTitle) missingFields.push("role_title");
  if (!headcount) missingFields.push("headcount");
  if (!payType) missingFields.push("pay_type");
  if (payType === "paid" && !payAmountInr) missingFields.push("pay_amount_inr");
  if (!dateHint) missingFields.push("date");
  if (!shiftHint) missingFields.push("shift_time");
  if (!mapUrl) missingFields.push("map_url");
  if (!dressCode) missingFields.push("dress_code");

  return {
    title,
    category,
    city,
    roleTitle,
    headcount,
    payAmountInr,
    payType,
    dateHint,
    shiftHint,
    dressCode,
    mapUrl,
    benefits,
    missingFields,
    autoPublishBlocked: true,
  };
}
