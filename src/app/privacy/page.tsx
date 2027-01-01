import type { Metadata } from "next";
import Link from "next/link";
import { LegalContactBlock, LegalSection, LegalShell } from "@/components/legal/legal-shell";
import { LEGAL_CONFIG } from "@/lib/legal/config";

export const metadata: Metadata = {
  title: "Privacy Policy — CREWOR",
  description:
    "How CREWOR collects, uses, protects, shares and deletes personal information for users in India.",
};

export default function PrivacyPage() {
  return (
    <LegalShell
      activePath="/privacy"
      title="Privacy Policy"
      subtitle="How CREWOR collects, uses, stores, shares and protects personal information in India."
    >
      <p>
        This Privacy Policy explains how {LEGAL_CONFIG.brandName} collects, uses, stores, shares and
        protects personal information when you use our website, mobile application and related
        services (&ldquo;Platform&rdquo;). The Platform is operated by{" "}
        <strong>{LEGAL_CONFIG.operatorLegalName}</strong>, an individual operating under the brand
        name <strong>{LEGAL_CONFIG.brandName}</strong>, at{" "}
        <strong>{LEGAL_CONFIG.postalAddress}</strong>.
      </p>

      <LegalSection title="1. Information we collect">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Account &amp; sign-in:</strong> Name, email address, account identifier,
            authentication/security records, and details received from Google when you use Google
            Sign-In (never your Google password).
          </li>
          <li>
            <strong>Profile information:</strong> Profile photo (stored as optimized WebP on
            Cloudinary), phone number, city, short bio, skills, languages and date of birth (18+
            verification for Crew Members).
          </li>
          <li>
            <strong>Event applications:</strong> Answers to Agency application forms, availability,
            application statuses and selection history.{" "}
            <strong>CREWOR never asks for, collects or stores Aadhaar numbers or copies.</strong>
          </li>
          <li>
            <strong>Agency &amp; event data:</strong> Organisation name, city, representative contact
            details, event listings, schedules, roles and pay/benefit terms.
          </li>
          <li>
            <strong>Communications &amp; reports:</strong> Support requests, safety/incident reports
            and event updates.
          </li>
          <li>
            <strong>Technical &amp; session data:</strong> Device/browser metadata, IP address,
            security logs, Supabase authentication session cookies (used strictly for login and
            session continuity), and push notification tokens if enabled.
          </li>
          <li>
            <strong>Location:</strong> Selected city and venue details you provide or browse. We do
            not continuously track precise GPS location in the background.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="2. How we use information">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Create and secure accounts, authenticate users and prevent bots or abuse.</li>
          <li>Display profiles and event listings, and route applications to event Agencies.</li>
          <li>Send application updates, verification emails, password resets and event notices.</li>
          <li>Investigate reports, suspected fraud, misconduct and security incidents.</li>
          <li>Operate, debug and improve the Platform and comply with Indian law.</li>
        </ul>
      </LegalSection>

      <LegalSection title="3. When we share information">
        <p>
          <strong>A. The event Agency:</strong> When you apply to an event, your profile card and
          application details are shared with that event&apos;s Agency.{" "}
          <strong>
            Your mobile number and email remain hidden/blurred before selection and become visible
            to that event&apos;s Agency once your application is marked selected.
          </strong>{" "}
          Your application is not exposed to unrelated Agencies.
        </p>
        <p>
          <strong>B. Service providers:</strong> To operate CREWOR securely and reliably, we use:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li><strong>Supabase</strong> — database, authentication and Row Level Security.</li>
          <li><strong>Cloudinary</strong> — WebP image processing and hosting for profile &amp; blog photos.</li>
          <li><strong>Vercel</strong> — web application hosting and CDN caching.</li>
          <li><strong>Cloudflare Turnstile</strong> — bot protection on authentication forms.</li>
          <li><strong>Resend</strong> — transactional email delivery (one recipient per call).</li>
          <li><strong>Google</strong> — optional Google OAuth Sign-In.</li>
        </ul>
        <p>
          <strong>C. Authorities &amp; legal requirements:</strong> Where required by law, court
          order, lawful government request or to protect safety and legal rights. We do{" "}
          <strong>not</strong> sell personal information as a standalone data product.
        </p>
      </LegalSection>

      <LegalSection title="4. Payments and financial information">
        <p>
          CREWOR does not currently collect or hold event wages, stipends or reimbursements. Any
          future optional platform fees are currently unconfirmed (placeholder:{" "}
          <strong>{LEGAL_CONFIG.platformFeePlaceholder}</strong>). Agencies pay Crew Members
          directly; do not upload bank/UPI details to your public profile.
        </p>
      </LegalSection>

      <LegalSection title="5. How we protect information">
        <p>
          We enforce Postgres Row Level Security (RLS), encrypted HTTPS transmission, server-side
          authentication verification, contact masking prior to selection, and restricted server-only
          credentials. No online service can guarantee absolute security; use a strong password and
          report suspected compromise promptly.
        </p>
      </LegalSection>

      <LegalSection title="6. Retention and account deletion">
        <p>
          We retain personal information only as long as reasonably necessary to operate the
          Platform, maintain event/application records, resolve disputes, prevent fraud and meet
          legal obligations.
        </p>
        <p>
          You may permanently delete your account right now using our{" "}
          <Link href="/delete-account" className="font-medium underline underline-offset-4">
            Delete Account page
          </Link>{" "}
          or by emailing <strong>{LEGAL_CONFIG.privacyEmail}</strong> with &ldquo;Privacy Request&rdquo;
          in the subject line. Note that deleting your CREWOR account does not automatically erase
          records already received by an Agency for an event you applied to.
        </p>
      </LegalSection>

      <LegalSection title="7. Your choices and rights">
        <p>
          Subject to applicable Indian data protection law, you may request access, correction,
          deletion, consent withdrawal (where applicable) or raise a privacy grievance by contacting{" "}
          <strong>{LEGAL_CONFIG.privacyEmail}</strong> from your registered email address.
        </p>
      </LegalSection>

      <LegalSection title="8. Cookies and similar technologies">
        <p>
          We use essential authentication cookies required to keep you signed in securely. You can
          control cookies via browser settings, though disabling essential cookies will prevent
          sign-in from functioning.
        </p>
      </LegalSection>

      <LegalSection title="9. Children (18+ only)">
        <p>
          CREWOR is strictly intended for individuals aged <strong>18 years or older</strong>. If
          you believe an account belongs to someone under 18, contact{" "}
          <strong>{LEGAL_CONFIG.privacyEmail}</strong> so we can review and remove it.
        </p>
      </LegalSection>

      <LegalSection title="10. Processing outside India">
        <p>
          Our third-party providers listed in Section 3 may process data on servers located outside
          India, subject to applicable law and contractual/technical safeguards.
        </p>
      </LegalSection>

      <LegalSection title="11. Third-party links and services">
        <p>
          Links to third-party sites (such as Google or event venue map links) are governed by their
          own privacy policies.
        </p>
      </LegalSection>

      <LegalSection title="12. Changes to this Policy">
        <p>
          We will update the &ldquo;Last updated&rdquo; date whenever this Policy changes and
          provide additional notice where required by law.
        </p>
      </LegalSection>

      <LegalSection title="13. Contact and privacy grievances">
        <LegalContactBlock />
      </LegalSection>
    </LegalShell>
  );
}
