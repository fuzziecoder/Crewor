import type { Metadata } from "next";
import { WelcomeSections1To3 } from "@/components/welcome/welcome-sections-1-3";

export const metadata: Metadata = {
  title: "Crewor — Event crews, without the WhatsApp chaos",
  description:
    "Mobile-first event staffing platform in India. Agencies post verified shifts, crews apply free in one tap, check in with QR, and track pay clearly.",
  openGraph: {
    title: "Crewor — Event crews, without the WhatsApp chaos",
    description:
      "Verified event staffing for workers and agencies. Free to apply, private event groups, QR attendance, and transparent pay tracking.",
    type: "website",
  },
};

export default function WelcomePage() {
  return <WelcomeSections1To3 />;
}
