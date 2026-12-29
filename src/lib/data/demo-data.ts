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

export interface DemoEvent {
  id: string;
  title: string;
  agency: string;
  agencyVerified: boolean;
  category: DemoCategory;
  city: string;
  venue: string;
  mapUrl: string;
  dateLabel: string;
  shiftLabel: string;
  roleTitle: string;
  headcount: number;
  confirmedCount: number;
  payType: DemoPayType;
  payAmountInr: number | null;
  dressCode: string;
  benefits: string[];
  teamLeader: string;
  applyOpen: boolean;
  isVolunteer?: boolean;
  description: string;
}

export const DEMO_EVENTS: DemoEvent[] = [
  {
    id: "evt-wedding-chennai",
    title: "Grand South Indian Wedding Catering",
    agency: "Kaveri Events & Crew",
    agencyVerified: true,
    category: "weddings",
    city: "Chennai",
    venue: "ITC Grand Chola, Guindy",
    mapUrl: "https://maps.google.com/?q=ITC+Grand+Chola+Chennai",
    dateLabel: "12 Jan 2027",
    shiftLabel: "5:00 PM – 11:30 PM",
    roleTitle: "Banquet Service Crew",
    headcount: 24,
    confirmedCount: 16,
    payType: "paid",
    payAmountInr: 1200,
    dressCode: "Black trousers, crisp white shirt, formal shoes",
    benefits: ["Dinner provided", "Return cab after 11 PM"],
    teamLeader: "Karthik R.",
    applyOpen: true,
    description:
      "Premium wedding reception dinner service. Briefing starts 30 minutes before doors open at Ballroom B.",
  },
  {
    id: "evt-tech-bengaluru",
    title: "India AI Builders Summit",
    agency: "Orbit Live Staffing",
    agencyVerified: true,
    category: "tech",
    city: "Bengaluru",
    venue: "KTPO Convention Center, Whitefield",
    mapUrl: "https://maps.google.com/?q=KTPO+Convention+Center+Bengaluru",
    dateLabel: "18 Jan 2027",
    shiftLabel: "7:30 AM – 5:30 PM",
    roleTitle: "Registration & Badge Desk",
    headcount: 18,
    confirmedCount: 12,
    payType: "paid",
    payAmountInr: 1500,
    dressCode: "Smart casuals + event tee (provided)",
    benefits: ["Breakfast & lunch", "Event T-shirt", "Certificate"],
    teamLeader: "Ananya S.",
    applyOpen: true,
    description:
      "Welcome attendees, scan QR passes, hand out badges and swag kits for 2,000+ developers.",
  },
  {
    id: "evt-concert-mumbai",
    title: "Sunset Indie Music Festival",
    agency: "Pulse Stage Ops",
    agencyVerified: true,
    category: "concerts",
    city: "Mumbai",
    venue: "Mahalaxmi Racecourse",
    mapUrl: "https://maps.google.com/?q=Mahalaxmi+Racecourse+Mumbai",
    dateLabel: "25 Jan 2027",
    shiftLabel: "2:00 PM – 11:00 PM",
    roleTitle: "VIP Zone Ushers",
    headcount: 30,
    confirmedCount: 22,
    payType: "stipend",
    payAmountInr: 900,
    dressCode: "All black + comfortable sneakers",
    benefits: ["Meals", "Festival pass access"],
    teamLeader: "Rohan D.",
    applyOpen: true,
    description:
      "Manage VIP lane wristband checks and guide guests to seating decks smoothly.",
  },
  {
    id: "evt-community-marina",
    title: "Marina Beach Clean-Up Drive",
    agency: "CoastGuard Volunteers Collective",
    agencyVerified: true,
    category: "community",
    city: "Chennai",
    venue: "Marina Beach Lighthouse Entry",
    mapUrl: "https://maps.google.com/?q=Marina+Beach+Lighthouse+Chennai",
    dateLabel: "26 Jan 2027",
    shiftLabel: "6:00 AM – 9:00 AM",
    roleTitle: "Volunteer Crew",
    headcount: 60,
    confirmedCount: 38,
    payType: "benefit_only",
    payAmountInr: null,
    dressCode: "Sportswear & cap",
    benefits: ["Breakfast", "Gloves & kit", "Certificate"],
    teamLeader: "Divya M.",
    applyOpen: true,
    isVolunteer: true,
    description:
      "Partner-verified morning clean-up drive. All safety gloves and waste bags provided on site.",
  },
];

export const SAMPLE_WHATSAPP_POST = `Urgent! Grand Wedding Catering Crew Needed
Chennai - ITC Grand Chola
24 waiters / service crew required
Pay: Rs. 1200 per shift + dinner
Shift: 5:00 PM to 11:30 PM`;

export const DEMO_APPLICATIONS = [
  {
    id: "app-1",
    eventId: "evt-wedding-chennai",
    eventTitle: "Grand South Indian Wedding Catering",
    roleTitle: "Banquet Service Crew",
    status: "selected" as const,
    updatedAt: "2 hours ago",
    payLabel: "₹1,200",
  },
  {
    id: "app-2",
    eventId: "evt-tech-bengaluru",
    eventTitle: "India AI Builders Summit",
    roleTitle: "Registration & Badge Desk",
    status: "shortlisted" as const,
    updatedAt: "Yesterday",
    payLabel: "₹1,500",
  },
  {
    id: "app-3",
    eventId: "evt-concert-mumbai",
    eventTitle: "Sunset Indie Music Festival",
    roleTitle: "VIP Zone Ushers",
    status: "applied" as const,
    updatedAt: "3 days ago",
    payLabel: "₹900 stipend",
  },
];

export const DEMO_PAYMENTS = [
  {
    id: "pay-1",
    eventTitle: "Grand South Indian Wedding Catering",
    dateLabel: "12 Jan 2027",
    agreedAmountInr: 1200,
    status: "approved" as const,
  },
  {
    id: "pay-2",
    eventTitle: "Chennai Startup Expo",
    dateLabel: "28 Dec 2026",
    agreedAmountInr: 1400,
    status: "paid" as const,
  },
];
