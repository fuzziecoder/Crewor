# Testing Strategy (`docs/TESTING.md`)

## Unit & Validation Tests (Vitest)
- Run with `npm run test`.
- Covers Zod schemas (18+ age gate, no-Aadhaar rejection, org onboarding validation) and static checks confirming Phase 0 RLS policy structure.

## Database RLS Tests
- SQL policy test script: [`supabase/tests/phase0_rls.sql`](../supabase/tests/phase0_rls.sql).
- Tests allowed and denied scenarios for:
  - User reading/updating own profile vs another user's private profile/contacts.
  - Self-promotion attempt to `is_admin = true` (blocked).
  - Non-admin attempting to set `organisations.status = 'verified'` (blocked).

## End-to-End Tests (Playwright)
- Run with `npm run test:e2e` on mobile viewport (`390×844`).
- Phase 0 smoke test verifies the landing shell renders the Crewor logo and Aurora theme with zero horizontal overflow.
- Phase 1 adds all 10 acceptance tests plus the full wedding catering journey.
