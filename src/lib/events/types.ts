export type EventCategory =
  | "tech"
  | "weddings"
  | "catering"
  | "corporate"
  | "promotions"
  | "concerts"
  | "sports"
  | "community";

export type EventPayType = "paid" | "stipend" | "unpaid" | "benefit_only";
export type ListingTab = "paid" | "unpaid" | "ngo" | "for_cause";

export interface LiveEvent {
  id: string;
  agencyId?: string | null;
  agencyHandle?: string | null;
  title: string;
  agency: string;
  agencyVerified: boolean;
  category: EventCategory;
  city: string;
  venue: string;
  lat?: number | null;
  lng?: number | null;
  distanceKm: number;
  mapUrl: string;
  dateLabel: string;
  whenTag: "today" | "tomorrow" | "upcoming";
  closeDateLabel: string;
  shiftLabel: string;
  roleTitle: string;
  headcount: number;
  confirmedCount: number;
  maleHeadcount?: number | null;
  femaleHeadcount?: number | null;
  maleAccepted?: number;
  femaleAccepted?: number;
  payType: EventPayType;
  listingTab: ListingTab;
  payAmountInr: number | null;
  dressCode: string;
  benefits: string[];
  teamLeader: string;
  applyOpen: boolean;
  isVolunteer?: boolean;
  description: string;
  coverImageUrl?: string | null;
  coverGradient: string;
  friendsGoing: string[];
  userStatus?: string | null;
}

const CATEGORY_GRADIENTS: Record<EventCategory, string> = {
  weddings: "linear-gradient(135deg, #1A1E1F 0%, #3E2A35 55%, #DCFCE7 100%)",
  tech: "linear-gradient(135deg, #0F172A 0%, #1E293B 60%, #A3EA75 100%)",
  catering: "linear-gradient(135deg, #1A1E1F 0%, #244032 60%, #BBF7D0 100%)",
  corporate: "linear-gradient(135deg, #111827 0%, #374151 60%, #E5E7EB 100%)",
  promotions: "linear-gradient(135deg, #1A1E1F 0%, #1F2937 55%, #86EFAC 100%)",
  concerts: "linear-gradient(135deg, #09090B 0%, #27272A 55%, #A3EA75 100%)",
  sports: "linear-gradient(135deg, #14532D 0%, #166534 55%, #DCFCE7 100%)",
  community: "linear-gradient(135deg, #064E3B 0%, #065F46 55%, #D1FAE5 100%)",
};

export interface RawDbEvent {
  id: string;
  org_id?: string | null;
  title: string;
  category: string;
  description?: string | null;
  city: string;
  pay_type: string;
  status: string;
  is_volunteer?: boolean | null;
  apply_open_at?: string | null;
  apply_close_at?: string | null;
  dress_code?: string | null;
  cover_image_url?: string | null;
  created_at: string;
  organisations?: { name?: string | null; handle?: string | null; status?: string | null } | Array<{ name?: string | null; handle?: string | null; status?: string | null }> | null;
  venues?: { name?: string | null; city?: string | null; map_url?: string | null; lat?: number | null; lng?: number | null } | Array<{ name?: string | null; city?: string | null; map_url?: string | null; lat?: number | null; lng?: number | null }> | null;
  positions?: Array<{
    id?: string;
    title?: string | null;
    headcount?: number | null;
    confirmed_count?: number | null;
    male_headcount?: number | null;
    female_headcount?: number | null;
    pay_amount_inr?: number | null;
  }> | null;
  shifts?: Array<{ label?: string | null; start_at?: string | null; end_at?: string | null }> | null;
  benefits?: Array<{ label?: string | null }> | null;
  accepted_count?: number;
  male_accepted?: number;
  female_accepted?: number;
  user_status?: string | null;
}

function getWhenTag(startIso: string | null | undefined): "today" | "tomorrow" | "upcoming" {
  if (!startIso) return "upcoming";
  const d = new Date(startIso);
  if (Number.isNaN(d.getTime())) return "upcoming";
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((target - today) / 86400000);
  if (diffDays === 0) return "today";
  if (diffDays === 1) return "tomorrow";
  return "upcoming";
}

export function extractCoordsFromMapUrl(
  url: string | null | undefined
): { lat: number; lng: number } | null {
  if (!url) return null;
  // Patterns: @lat,lng  |  ?q=lat,lng  |  !3dlat!4dlng
  const patterns = [
    /@(-?\d+\.\d+),(-?\d+\.\d+)/,
    /[?&](?:q|ll|destination)=(-?\d+\.\d+),(-?\d+\.\d+)/,
    /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/,
  ];
  for (const re of patterns) {
    const m = re.exec(url);
    if (m) {
      const lat = Number(m[1]);
      const lng = Number(m[2]);
      if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
        return { lat, lng };
      }
    }
  }
  return null;
}

export function mapDbEventToLiveEvent(row: RawDbEvent): LiveEvent {
  const org = Array.isArray(row.organisations) ? row.organisations[0] : row.organisations;
  const venue = Array.isArray(row.venues) ? row.venues[0] : row.venues;
  const positions = Array.isArray(row.positions) ? row.positions : [];
  const primaryPos = positions[0];
  const shifts = Array.isArray(row.shifts) ? row.shifts : [];
  const firstShift = shifts[0];
  const benefits = (Array.isArray(row.benefits) ? row.benefits : [])
    .map((b) => b?.label)
    .filter((v): v is string => Boolean(v));

  const category = (
    ["tech", "weddings", "catering", "corporate", "promotions", "concerts", "sports", "community"].includes(
      row.category
    )
      ? row.category
      : "corporate"
  ) as EventCategory;

  const payType = (
    ["paid", "stipend", "unpaid", "benefit_only"].includes(row.pay_type)
      ? row.pay_type
      : "paid"
  ) as EventPayType;

  const listingTab: ListingTab =
    category === "community"
      ? "for_cause"
      : payType === "unpaid" || payType === "benefit_only"
      ? "unpaid"
      : "paid";

  const headcount = positions.reduce((s, p) => s + (Number(p?.headcount) || 0), 0);
  const posConfirmed = positions.reduce((s, p) => s + (Number(p?.confirmed_count) || 0), 0);
  const confirmedCount = Math.max(posConfirmed, Number(row.accepted_count ?? 0));
  const maleHeadcount =
    primaryPos?.male_headcount !== null && primaryPos?.male_headcount !== undefined
      ? Number(primaryPos.male_headcount)
      : null;
  const femaleHeadcount =
    primaryPos?.female_headcount !== null && primaryPos?.female_headcount !== undefined
      ? Number(primaryPos.female_headcount)
      : null;

  const dateSource = firstShift?.start_at || row.created_at;
  const dateLabel = new Date(dateSource).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const shiftLabel =
    shifts.length > 1
      ? `${shifts.length} days · ${firstShift?.label || "Multi-day"}`
      : firstShift?.label || "Timing TBA";

  const closeDateLabel = row.apply_close_at
    ? new Date(row.apply_close_at).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      })
    : "Open until filled";

  const now = Date.now();
  const applyOpen =
    (!row.apply_open_at || new Date(row.apply_open_at).getTime() <= now) &&
    (!row.apply_close_at || new Date(row.apply_close_at).getTime() >= now);

  return {
    id: String(row.id),
    agencyId: row.org_id ? String(row.org_id) : null,
    title: String(row.title),
    agency: org?.name || "Crewor Agency",
    agencyHandle: org?.handle || null,
    agencyVerified: org?.status === "verified",
    category,
    city: String(row.city),
    venue: venue?.name || row.city,
    lat: venue?.lat !== null && venue?.lat !== undefined ? Number(venue.lat) : extractCoordsFromMapUrl(venue?.map_url)?.lat ?? null,
    lng: venue?.lng !== null && venue?.lng !== undefined ? Number(venue.lng) : extractCoordsFromMapUrl(venue?.map_url)?.lng ?? null,
    distanceKm: 0,
    mapUrl: venue?.map_url || `https://maps.google.com/?q=${encodeURIComponent(venue?.name || row.city)}`,
    dateLabel,
    whenTag: getWhenTag(firstShift?.start_at),
    closeDateLabel,
    shiftLabel,
    roleTitle: primaryPos?.title || "Event Crew",
    headcount: headcount || 0,
    confirmedCount,
    maleHeadcount,
    femaleHeadcount,
    maleAccepted: Number(row.male_accepted ?? 0),
    femaleAccepted: Number(row.female_accepted ?? 0),
    payType,
    listingTab,
    payAmountInr:
      primaryPos?.pay_amount_inr !== null && primaryPos?.pay_amount_inr !== undefined
        ? Number(primaryPos.pay_amount_inr)
        : null,
    dressCode: row.dress_code || "Shared after confirmation",
    benefits,
    teamLeader: "Assigned after confirmation",
    applyOpen,
    isVolunteer: Boolean(row.is_volunteer),
    description: row.description || "",
    coverImageUrl: row.cover_image_url || null,
    coverGradient: CATEGORY_GRADIENTS[category],
    friendsGoing: [],
    userStatus: row.user_status ?? null,
  };
}
