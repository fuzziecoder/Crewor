# Security & Legal Review Flags (`docs/SECURITY.md`)

## Enforced Technical Controls
- **No secrets committed:** `.env*` ignored; only `.env.example` tracked. `SUPABASE_SERVICE_ROLE_KEY` is strictly server-only (`src/lib/supabase/admin.ts`).
- **RLS everywhere:** Every Postgres table enables RLS by default; UI checks are never the sole barrier.
- **Age 18+ gate:** Enforced in both Zod validation (`src/lib/validation/auth.ts`) and Postgres `CHECK` constraint on `profiles.dob`.
- **Zero Aadhaar policy:** We never request, store, or accept Aadhaar numbers or document copies. Zod helper `rejectAadhaarText` guards free-text profile/notes fields in Phase 1.
- **Phone & email privacy:** Phone numbers live in `profile_contacts`; both phone and email remain withheld by the server and Postgres RLS (`null` sent to browser) until the worker's application status is `selected` for that organiser's event.
- **Private Storage:** All event photos, issue photos, and agency documents use signed, expiring URLs.
- **Single-recipient emails:** Bulk notifications send one API call per recipient (never CC/BCC).

## Items Flagged for Legal Review (Pre-Launch / Pre-Phase 3)
> [!WARNING]
> Have qualified Indian legal counsel review the following before public launch or payment processing:
- **DPDP Act 2023 (India):** Consent notices, data retention/deletion timelines, grievance officer contact, and breach notification workflow.
- **Gig / Platform Worker Laws:** Code on Social Security 2020 and state-level gig worker welfare acts (e.g., Karnataka, Rajasthan, Tamil Nadu) covering contract wording, payout timelines, and benefits labeling.
- **Worker Classification & Minors:** Confirming 18+ age self-attestation meets local event/hospitality labor rules (especially late-night/alcohol-serving venues).
- **Payments (Phase 3):** Using an RBI-licensed Payment Aggregator / escrow flow rather than holding funds directly; TDS/GST obligations for agencies and workers.
- **Safety Mode & Harassment Reporting (Phase 3):** Alignment with PoSH Act obligations where applicable and emergency escalation disclaimers.
- **Contact Disclosure on Selection (Added 2026-12-31):** Product owner requested revealing applicant mobile number and email automatically once an application is marked `selected` (without a separate post-selection consent checkbox), while keeping them hidden/blurred before selection. Confirm application-stage notice wording and DPDP Act 2023 compliance before public launch; update `AGENTS.md` Rule #5 once co-owner (`@fuzziecoder`) signs off.
