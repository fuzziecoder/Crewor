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
  distanceKm: number;
  mapUrl: string;
  dateLabel: string;
  whenTag: "today" | "tomorrow" | "upcoming";
  closeDateLabel: string;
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
  /** Original Crewor CSS art gradient (no third-party photos copied) */
  coverGradient: string;
  friendsGoing: string[]; // Only friends who opted in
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
    distanceKm: 3.4,
    mapUrl: "https://maps.google.com/?q=ITC+Grand+Chola+Chennai",
    dateLabel: "12 Jan 2027",
    whenTag: "today",
    closeDateLabel: "Closes 11 Jan, 6 PM",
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
    coverGradient: "linear-gradient(145deg, #2C3E50 0%, #4A607A 45%, #D7A86E 100%)",
    friendsGoing: ["Ananya", "Vikram"],
  },
  {
    id: "evt-tech-bengaluru",
    title: "India AI Builders Summit",
    agency: "Orbit Live Staffing",
    agencyVerified: true,
    category: "tech",
    city: "Bengaluru",
    venue: "KTPO Convention Center, Whitefield",
    distanceKm: 6.8,
    mapUrl: "https://maps.google.com/?q=KTPO+Convention+Center+Bengaluru",
    dateLabel: "18 Jan 2027",
    whenTag: "tomorrow",
    closeDateLabel: "Closes 16 Jan, 9 PM",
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
    coverGradient: "linear-gradient(145deg, #0F2027 0%, #203A43 52%, #2C5364 100%)",
    friendsGoing: ["Riya"],
  },
  {
    id: "evt-concert-mumbai",
    title: "Sunset Indie Music Festival",
    agency: "Pulse Stage Ops",
    agencyVerified: true,
    category: "concerts",
    city: "Mumbai",
    venue: "Mahalaxmi Racecourse",
    distanceKm: 4.1,
    mapUrl: "https://maps.google.com/?q=Mahalaxmi+Racecourse+Mumbai",
    dateLabel: "25 Jan 2027",
    whenTag: "upcoming",
    closeDateLabel: "Closes 23 Jan, 5 PM",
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
    coverGradient: "linear-gradient(145deg, #3A1C71 0%, #6A3093 50%, #D76D77 100%)",
    friendsGoing: ["Kabir", "Neha", "Dev"],
  },
  {
    id: "evt-corporate-hyderabad",
    title: "FinTech Leaders Conclave",
    agency: "Vertex Crew India",
    agencyVerified: true,
    category: "corporate",
    city: "Hyderabad",
    venue: "HITEX Exhibition Center",
    distanceKm: 5.2,
    mapUrl: "https://maps.google.com/?q=HITEX+Exhibition+Center+Hyderabad",
    dateLabel: "29 Jan 2027",
    whenTag: "upcoming",
    closeDateLabel: "Closes 27 Jan, 8 PM",
    shiftLabel: "8:00 AM – 6:00 PM",
    roleTitle: "Hospitality & Stage Runner",
    headcount: 14,
    confirmedCount: 9,
    payType: "paid",
    payAmountInr: 1350,
    dressCode: "Black formal attire",
    benefits: ["Buffet lunch", "Travel allowance"],
    teamLeader: "Suresh K.",
    applyOpen: true,
    description:
      "Support keynote speakers backstage, escort VIP delegates, and assist floor managers.",
    coverGradient: "linear-gradient(145deg, #1E3C72 0%, #2A5298 55%, #5A82C4 100%)",
    friendsGoing: [],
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
