import type { Metadata } from "next";
import Link from "next/link";
import { LegalContactBlock, LegalSection, LegalShell } from "@/components/legal/legal-shell";
import { LEGAL_CONFIG } from "@/lib/legal/config";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy — CREWOR",
  description:
    "How cancellations, event changes, withdrawals, platform fees and refund questions work on CREWOR.",
};

export default function RefundPage() {
  return (
    <LegalShell
      activePath="/refund"
      title="Refund & Cancellation Policy"
      subtitle="How cancellations, withdrawals, event changes, direct Agency payments and future platform fees are handled."
    >
      <p>
        This Refund &amp; Cancellation Policy explains how cancellations, withdrawals, event
        changes, payments and refund-related concerns are handled on {LEGAL_CONFIG.brandName},
        operated by <strong>{LEGAL_CONFIG.operatorLegalName}</strong> at{" "}
        <strong>{LEGAL_CONFIG.postalAddress}</strong>.
      </p>

      <LegalSection title="1. CREWOR's current payment model">
        <p>
          <strong>Crew Members never pay to apply for events.</strong> Under CREWOR&apos;s current
          operating model, <strong>Agencies pay Crew Members directly</strong>.
        </p>
        <p>CREWOR does not:</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Collect or hold event wages, stipends or reimbursements.</li>
          <li>Operate an escrow or wallet for event payments.</li>
          <li>Transfer event payments from Agencies to Crew Members.</li>
          <li>Settle wage disputes or issue refunds for payments CREWOR never received.</li>
        </ul>
      </LegalSection>

      <LegalSection title="2. Crew Member withdrawal or cancellation">
        <p>
          If you apply for or are selected for an event and can no longer attend, notify the Agency
          as soon as possible. Any consequences for withdrawal, non-attendance or early departure
          depend on the disclosed event terms, your agreement with the Agency and applicable law.
        </p>
      </LegalSection>

      <LegalSection title="3. Agency cancellation or event changes">
        <p>
          The Agency is responsible for notifying applicants and selected Crew Members if an event
          is cancelled, postponed, relocated or materially changed. Contact the Agency directly
          regarding any unpaid work performed or agreed expense reimbursement. CREWOR does not pay
          wages or reimburse event expenses on an Agency&apos;s behalf.
        </p>
      </LegalSection>

      <LegalSection title="4. Unpaid and benefit-only opportunities">
        <p>
          Non-cash benefits (meals, T-shirts, certificates, merchandise or experience) must be
          clearly described before application or acceptance and are not cash payment unless stated
          otherwise. If a promised benefit is not delivered, contact the Agency first; you may also
          report the listing to CREWOR for platform review.
        </p>
      </LegalSection>

      <LegalSection title="5. Disputes about payment or event conditions">
        <ol className="list-decimal space-y-1.5 pl-5">
          <li>Contact the Agency using the event contact details shared after selection.</li>
          <li>Provide the listing, selection confirmation, messages and attendance record.</li>
          <li>
            If unresolved, write to <strong>{LEGAL_CONFIG.supportEmail}</strong>. We may review
            whether Platform rules were breached, though we cannot adjudicate employment claims.
          </li>
        </ol>
      </LegalSection>

      <LegalSection title="6. CREWOR platform fees and subscriptions">
        <p>
          Pricing for any optional future CREWOR platform fee, subscription or listing charge is{" "}
          <strong>not yet confirmed</strong> (current placeholder:{" "}
          <strong>{LEGAL_CONFIG.platformFeePlaceholder}</strong>). No platform charge applies unless
          explicitly disclosed with tax, billing period, renewal and refund terms prior to purchase.
          This Policy will be updated before any paid feature launches.
        </p>
      </LegalSection>

      <LegalSection title="7. Fraud, duplicate payments and unauthorised transactions">
        <p>
          If you believe a payment was made to CREWOR in error, duplicated or unauthorised, contact{" "}
          <strong>{LEGAL_CONFIG.supportEmail}</strong> promptly with the transaction reference. If
          you paid an Agency directly, contact the Agency and your bank or payment provider.
        </p>
      </LegalSection>

      <LegalSection title="8. Contact and complaints">
        <LegalContactBlock />
        <p className="pt-2 text-xs text-[var(--text-ash)]">
          See also our{" "}
          <Link href="/terms" className="underline underline-offset-4">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline underline-offset-4">
            Privacy Policy
          </Link>
          .
        </p>
      </LegalSection>
    </LegalShell>
  );
}
