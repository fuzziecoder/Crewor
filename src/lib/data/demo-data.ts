export type DemoCategory =
  | "tech"
  | "weddings"
  | "catering"
  | "corporate"
  | "promotions"
  | "concerts"
  | "sports"
  | "community";

export type DemoPayType = "paid" | "stipend" | "unpaid" | "benefit_only";
export type ListingTab = "paid" | "unpaid" | "ngo" | "for_cause";

export type DemoEvent = import("@/lib/events/types").LiveEvent;

// All mock data removed — Crewor reads strictly from live Supabase tables.
export const DEMO_EVENTS: DemoEvent[] = [];
export const DEMO_APPLICATIONS: Array<{
  id: string;
  eventId: string;
  eventTitle: string;
  roleTitle: string;
  payLabel: string;
  status: string;
}> = [];
export const DEMO_PAYMENTS: Array<{
  id: string;
  eventTitle: string;
  roleTitle: string;
  amountInr: number;
  status: string;
}> = [];
export const SAMPLE_WHATSAPP_POST = "";
