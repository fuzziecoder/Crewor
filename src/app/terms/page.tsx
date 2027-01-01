import type { Metadata } from "next";
import Link from "next/link";
import { LegalContactBlock, LegalSection, LegalShell } from "@/components/legal/legal-shell";
import { LEGAL_CONFIG } from "@/lib/legal/config";

export const metadata: Metadata = {
  title: "Terms of Service — CREWOR",
  description:
    "Terms governing access to and use of the CREWOR event staffing platform for Crew Members and Agencies in India.",
};

export default function TermsPage() {
  return (
    <LegalShell
      activePath="/terms"
      title="Terms of Service"
      subtitle="These Terms govern your access to and use of the CREWOR website, mobile app, and related services."
    >
      <p>
        These Terms of Service (&ldquo;Terms&rdquo;) govern your access to and use of the{" "}
        {LEGAL_CONFIG.brandName} website, mobile application and related services (&ldquo;Platform&rdquo;).
        The Platform is operated by <strong>{LEGAL_CONFIG.operatorLegalName}</strong>, an individual
        operating under the brand name <strong>{LEGAL_CONFIG.brandName}</strong> (&ldquo;CREWOR&rdquo;,
        &ldquo;we&rdquo;, &ldquo;us&rdquo; or &ldquo;our&rdquo;), with the principal address at{" "}
        <strong>{LEGAL_CONFIG.postalAddress}</strong>.
      </p>
      <p>
        By registering for, accessing or using {LEGAL_CONFIG.brandName}, you agree to these Terms.
        If you do not agree, do not use the Platform.
      </p>

      <LegalSection title="1. What CREWOR does">
        <p>
          CREWOR is an online platform connecting event organisers, agencies and other organisations
          (&ldquo;Agencies&rdquo;) with adults interested in participating in event-related work or
          volunteering (&ldquo;Crew Members&rdquo;).
        </p>
        <p>
          Opportunities may include paid work, stipends, unpaid volunteering, or opportunities
          offering non-cash benefits such as meals, merchandise, certificates or experience.{" "}
          <strong>Crew Members never pay a fee to create an account or apply for events.</strong>
        </p>
        <p>
          <strong>CREWOR is an intermediary platform.</strong> Unless an event is published directly
          under <strong>Crewor Official</strong> or a separate written agreement states otherwise,
          CREWOR is not the organiser, employer, recruiter of record, payroll provider or contracting
          party for an event opportunity. The Agency that publishes an opportunity is responsible for
          the event, accuracy of its listing, selection decisions, payments and on-site management.
        </p>
      </LegalSection>

      <LegalSection title="2. Eligibility and accounts">
        <p>
          You must be at least <strong>18 years old</strong> to create an account or use CREWOR.
          Crew Members confirm their date of birth (18+) during setup.
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Provide accurate, current and complete registration and profile information.</li>
          <li>Keep your login credentials secure and notify us if you suspect unauthorised access.</li>
          <li>Use only an account that belongs to you and keep your contact details up to date.</li>
          <li>Do not impersonate another person or misrepresent your qualifications or identity.</li>
        </ul>
        <p>
          You may register using email or Google Sign-In. When using Google Sign-In, authentication
          is also subject to Google&apos;s applicable terms and privacy practices.
        </p>
        <p>
          <strong>No Aadhaar collection:</strong> CREWOR never asks for, collects or stores Aadhaar
          numbers or copies of Aadhaar cards.
        </p>
      </LegalSection>

      <LegalSection title="3. Agency accounts and responsibilities">
        <p>
          An Agency must provide accurate information about itself and its event opportunities and
          represents that it is authorised to publish and manage the listings it posts.
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Provide truthful event descriptions, dates, locations, duties, hours, dress code and selection requirements.</li>
          <li>Clearly state whether an opportunity is paid, stipend-based, unpaid, NGO, or for-cause / benefit-only.</li>
          <li>Disclose pay amounts, calculation methods, timing, conditions and non-cash benefits before applications are submitted.</li>
          <li>Make lawful selection decisions and treat applicants fairly.</li>
          <li>Obtain venue approvals, licences, permissions and insurance required for the event.</li>
          <li>Provide supervision, safety arrangements, emergency contacts and incident reporting.</li>
          <li>Pay selected Crew Members directly where payment has been promised.</li>
          <li>Access applicant information only for legitimate event-related purposes and protect it.</li>
        </ul>
        <p>
          CREWOR may review and verify Agencies, but a verification badge or listing is not a
          guarantee of an Agency&apos;s identity, solvency, conduct, safety practices or performance.
        </p>
      </LegalSection>

      <LegalSection title="4. Applications, selection and event participation">
        <p>
          Submitting an application does not guarantee selection, payment, an interview or
          participation in an event. The Agency controls selection statuses (such as pending,
          shortlisted, waitlisted, selected or rejected).
        </p>
        <p>
          <strong>Contact visibility rule:</strong> Before selection, a Crew Member&apos;s mobile
          number and email remain hidden/blurred to the Agency. Once an application is marked{" "}
          <strong>selected</strong>, those contact details become visible to that event&apos;s Agency
          so it can coordinate event participation.
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Attend only events for which you have been selected or authorised.</li>
          <li>Follow reasonable, lawful event instructions and safety procedures.</li>
          <li>Treat participants, Agency staff, venue teams and the public respectfully.</li>
          <li>Do not engage in harassment, violence, discrimination, theft, fraud or unsafe misconduct.</li>
          <li>Do not share confidential event or applicant details without authorisation.</li>
        </ul>
      </LegalSection>

      <LegalSection title="5. Payments, platform fees and benefits">
        <p>
          Unless CREWOR introduces a documented payment service,{" "}
          <strong>
            CREWOR does not collect, hold, process, guarantee or transfer wages, stipends or
            reimbursements owed by an Agency to a Crew Member.
          </strong>{" "}
          Agencies pay Crew Members directly.
        </p>
        <p>
          <strong>Current platform fee:</strong> Applying for events is free for Crew Members. Any
          optional future platform fee or subscription pricing is not yet confirmed (placeholder:{" "}
          <strong>{LEGAL_CONFIG.platformFeePlaceholder}</strong>) and will be disclosed clearly
          before purchase.
        </p>
        <p>
          Non-cash benefits (meals, T-shirts, certificates, merchandise or experience) must be
          clearly labelled and are not cash payment unless expressly described as such. See our{" "}
          <Link href="/refund" className="underline underline-offset-4">
            Refund &amp; Cancellation Policy
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection title="6. Cancellations, changes and attendance">
        <p>
          Agencies should notify selected Crew Members promptly if an event is cancelled, postponed,
          relocated or materially changed. Crew Members should notify the Agency promptly if they
          can no longer attend. Consequences depend on the disclosed event terms and applicable law.
        </p>
      </LegalSection>

      <LegalSection title="7. Platform conduct and prohibited use">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>No unlawful activity, exploitation, forced labour, trafficking or abuse.</li>
          <li>No fake events, misleading payment promises or fraudulent opportunities.</li>
          <li>No harassment, stalking, discrimination, threats or misuse of personal data.</li>
          <li>No malware, scraping, unauthorised access or bypassing security controls.</li>
          <li>No forged certificates, false identity info or Aadhaar document collection.</li>
          <li>No unsolicited advertising or infringing content.</li>
        </ul>
      </LegalSection>

      <LegalSection title="8. User content and permissions">
        <p>
          You retain ownership of content you submit (&ldquo;User Content&rdquo;). You grant CREWOR
          a limited, non-exclusive, worldwide, royalty-free licence to host, store, display and
          process User Content solely to operate, secure and improve the Platform. When you apply
          to an event, you authorise CREWOR to share your application with that event&apos;s Agency.
        </p>
      </LegalSection>

      <LegalSection title="9. Safety, reporting and moderation">
        <p>
          Platform reporting tools are not a substitute for emergency services, security or medical
          care. In an immediate emergency, contact local emergency services first. We may restrict
          content or suspend accounts to protect users, investigate misuse or comply with law.
        </p>
      </LegalSection>

      <LegalSection title="10. Availability and third-party services">
        <p>
          CREWOR is provided on an &ldquo;as available&rdquo; basis. The Platform relies on
          third-party providers including Supabase, Google Sign-In, Cloudinary, Cloudflare Turnstile,
          Vercel and Resend, each governed by its own terms and privacy practices.
        </p>
      </LegalSection>

      <LegalSection title="11. Suspension and termination">
        <p>
          You may stop using CREWOR at any time and request permanent deletion on our{" "}
          <Link href="/delete-account" className="underline underline-offset-4">
            Delete Account
          </Link>{" "}
          page. We may suspend or terminate access for material breach, false information, fraud,
          safety risk or legal requirement.
        </p>
      </LegalSection>

      <LegalSection title="12. Disclaimers and limitation of liability">
        <p>
          To the maximum extent permitted by law, CREWOR does not guarantee selection, safe conduct
          of third-party events, payments or promised benefits, and is not liable for indirect,
          incidental or consequential loss arising from an Agency&apos;s event or user conduct.
          Nothing here excludes liability that cannot lawfully be excluded.
        </p>
      </LegalSection>

      <LegalSection title="13. Indemnity">
        <p>
          To the extent permitted by law, you agree to indemnify CREWOR against third-party claims
          and reasonable costs arising from your unlawful conduct, material breach of these Terms or
          infringement of another&apos;s rights, except to the extent caused by CREWOR&apos;s own
          breach or misconduct.
        </p>
      </LegalSection>

      <LegalSection title="14. Changes to these Terms">
        <p>
          We may update these Terms from time to time and revise the &ldquo;Last updated&rdquo; date.
          Continued use after the effective date constitutes acceptance where permitted by law.
        </p>
      </LegalSection>

      <LegalSection title="15. Governing law and disputes">
        <p>
          These Terms are governed by the laws of India. Subject to mandatory statutory rights,
          courts having jurisdiction over <strong>{LEGAL_CONFIG.jurisdictionCityState}</strong> will
          have jurisdiction over disputes relating to these Terms.
        </p>
      </LegalSection>

      <LegalSection title="16. Contact and grievance details">
        <LegalContactBlock />
      </LegalSection>
    </LegalShell>
  );
}
