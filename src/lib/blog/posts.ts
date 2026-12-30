export interface BlogPost {
  slug: string;
  title: string;
  date: string;
  tag: string;
  excerpt: string;
  body: string[];
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "running-event-shifts-without-whatsapp-chaos",
    title: "Running event shifts without WhatsApp chaos",
    date: "Dec 2026",
    tag: "Operations",
    excerpt:
      "How structured roles, flagged missing fields, and private event groups keep crew briefings clear.",
    body: [
      "Event staffing messages often arrive half-finished across dozens of forwarded chats. Important details like dress code, reporting gate, and return transport get buried.",
      "With Crewor, agencies paste the original post once, review any missing fields that get flagged, and publish only after explicit approval.",
      "Once workers accept an offer, they enter a private event group with only the confirmed crew, assigned team leader, and agency staff.",
    ],
  },
  {
    slug: "why-phone-privacy-matters-in-gig-staffing",
    title: "Why phone privacy matters in event staffing",
    date: "Dec 2026",
    tag: "Safety",
    excerpt:
      "Keeping contact details private until selection and mutual consent protects every worker.",
    body: [
      "Open group chats expose every applicant's phone number before anyone is even shortlisted.",
      "Crewor stores contact numbers separately and enforces Row Level Security so an agency sees a phone number only after the worker is selected, accepts the offer, and consents.",
      "Workers also never pay to apply, and Aadhaar numbers or copies are never collected.",
    ],
  },
  {
    slug: "qr-check-in-checklist-for-team-leaders",
    title: "A simple QR check-in checklist for event day",
    date: "Dec 2026",
    tag: "Field Guide",
    excerpt:
      "Prevent duplicate scans, log manual corrections cleanly, and close shift hours faster.",
    body: [
      "Manual paper attendance sheets cause disputes when shift closeouts happen late at night.",
      "Unique QR passes block duplicate check-ins automatically. Whenever a team leader records a manual correction, the change and reason are logged transparently.",
      "Clear attendance records make payment approval and disputes straightforward for both workers and agencies.",
    ],
  },
];
