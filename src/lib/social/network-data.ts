export type OrgProfileKind = "agency" | "manpower" | "organiser";

export const INTEREST_OPTIONS = [
  "Weddings",
  "Tech",
  "Concerts",
  "Catering",
  "Corporate",
  "Sports",
  "NGO",
  "For Cause",
] as const;

export type InterestTag = (typeof INTEREST_OPTIONS)[number];

export interface NetworkOrgProfile {
  id: string;
  name: string;
  kind: OrgProfileKind;
  city: string;
  verified: boolean;
  bio: string;
  specialties: InterestTag[];
  baseFollowers: number;
  openShiftsCount: number;
}

export interface NetworkWorkerProfile {
  id: string;
  name: string;
  city: string;
  verifiedHours: number;
  eventsAttended: number;
  level: string;
  skills: string[];
  interests: InterestTag[];
  badges: string[];
  followsAgencyIds: string[];
  followsYouBack?: boolean;
}

export const NETWORK_ORGS: NetworkOrgProfile[] = [
  {
    id: "org-kaveri",
    name: "Kaveri Events & Crew",
    kind: "agency",
    city: "Chennai",
    verified: true,
    bio: "Full-service wedding, banquet catering, and corporate hospitality staffing across South India.",
    specialties: ["Weddings", "Catering", "Corporate"],
    baseFollowers: 42,
    openShiftsCount: 3,
  },
  {
    id: "org-orbit",
    name: "Orbit Live Staffing",
    kind: "manpower",
    city: "Bengaluru",
    verified: true,
    bio: "Tech conferences, registration desks, badge scanning, and expo manpower on demand.",
    specialties: ["Tech", "Corporate"],
    baseFollowers: 68,
    openShiftsCount: 4,
  },
  {
    id: "org-pulse",
    name: "Pulse Stage Ops",
    kind: "organiser",
    city: "Mumbai",
    verified: true,
    bio: "Music festivals, live concerts, VIP lane management, and backstage runner teams.",
    specialties: ["Concerts", "Sports"],
    baseFollowers: 91,
    openShiftsCount: 2,
  },
  {
    id: "org-vertex",
    name: "Vertex Crew India",
    kind: "manpower",
    city: "Hyderabad",
    verified: true,
    bio: "Trained event ushers, hospitality staff, and multi-city promotional manpower.",
    specialties: ["Corporate", "Tech", "Weddings"],
    baseFollowers: 35,
    openShiftsCount: 5,
  },
  {
    id: "org-feed-chennai",
    name: "Feed Chennai Foundation",
    kind: "organiser",
    city: "Chennai",
    verified: true,
    bio: "Verified NGO running weekly food drives and community volunteer coordination.",
    specialties: ["NGO", "For Cause", "Catering"],
    baseFollowers: 54,
    openShiftsCount: 2,
  },
  {
    id: "org-ecocrew",
    name: "EcoCrew India",
    kind: "organiser",
    city: "Bengaluru",
    verified: true,
    bio: "Cause-driven Sunday rides, park clean-ups, and sustainability event marshaling.",
    specialties: ["For Cause", "NGO", "Sports"],
    baseFollowers: 47,
    openShiftsCount: 1,
  },
];

export const NETWORK_WORKERS: NetworkWorkerProfile[] = [
  {
    id: "usr-meera",
    name: "Meera Krishnan",
    city: "Chennai",
    verifiedHours: 34,
    eventsAttended: 5,
    level: "Lv 2 · Reliable",
    skills: ["Banquet Service", "Hospitality", "Registration Desk"],
    interests: ["Weddings", "Catering", "NGO"],
    badges: ["First Shift", "On-Time x3"],
    followsAgencyIds: ["org-kaveri", "org-feed-chennai"],
    followsYouBack: true,
  },
  {
    id: "usr-arjun",
    name: "Arjun Nair",
    city: "Bengaluru",
    verifiedHours: 48,
    eventsAttended: 7,
    level: "Lv 3 · Lead Ready",
    skills: ["Registration Desk", "Crowd Control", "Stage Runner"],
    interests: ["Tech", "Concerts", "Sports"],
    badges: ["First Shift", "Verified 5+"],
    followsAgencyIds: ["org-orbit", "org-pulse", "org-kaveri"],
    followsYouBack: true,
  },
  {
    id: "usr-riya",
    name: "Riya Menon",
    city: "Chennai",
    verifiedHours: 22,
    eventsAttended: 3,
    level: "Lv 2 · Active",
    skills: ["Ushering", "Hospitality"],
    interests: ["Concerts", "For Cause", "NGO"],
    badges: ["First Shift"],
    followsAgencyIds: ["org-kaveri", "org-feed-chennai", "org-ecocrew"],
    followsYouBack: false,
  },
  {
    id: "usr-vikram",
    name: "Vikram Rao",
    city: "Hyderabad",
    verifiedHours: 16,
    eventsAttended: 2,
    level: "Lv 1 · Rising",
    skills: ["Logistics", "Catering"],
    interests: ["Corporate", "Weddings", "Tech"],
    badges: ["First Shift"],
    followsAgencyIds: ["org-vertex", "org-kaveri"],
    followsYouBack: true,
  },
];

export const ORG_KIND_LABEL: Record<OrgProfileKind, string> = {
  agency: "Agency",
  manpower: "Manpower Agency",
  organiser: "Organiser",
};
