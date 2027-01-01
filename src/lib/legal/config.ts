/**
 * Single source of truth for Crewor legal page details.
 * Replace the bracketed placeholder strings here once finalized —
 * /terms, /privacy, /refund, and /delete-account update automatically.
 */
export const LEGAL_CONFIG = {
  brandName: "CREWOR",
  effectiveDate: "01 January 2027",
  lastUpdated: "01 January 2027",
  operatorLegalName: "[FULL LEGAL NAME]",
  postalAddress: "[FULL POSTAL ADDRESS, INDIA]",
  jurisdictionCityState: "[CITY, STATE, INDIA]",
  supportEmail: "[SUPPORT EMAIL]",
  privacyEmail: "[PRIVACY EMAIL]",
  grievanceOfficerName: "[NAME OR DESIGNATION]",
  grievanceEmail: "[GRIEVANCE EMAIL]",
  websiteUrl:
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    "https://crewor.in",
  /** Pricing is not yet finalized — displayed as 00 placeholder per product owner. */
  platformFeePlaceholder: "₹00",
  grievanceAckTimeline: "24 hours",
  grievanceResolveTimeline: "15 days",
} as const;
