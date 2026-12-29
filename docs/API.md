# API, Server Actions & Edge Functions (`docs/API.md`)

Phase 0 establishes the foundation clients and auth guards. Endpoints will be added in Phase 1.

## Phase 0 Helpers
- `src/lib/supabase/client.ts` — Browser client using anon key (`NEXT_PUBLIC_*`).
- `src/lib/supabase/server.ts` — Cookie-aware SSR client for Server Components / Server Actions.
- `src/lib/supabase/middleware.ts` — Session cookie refresher wired from `src/middleware.ts`.
- `src/lib/supabase/admin.ts` — Server-only service-role client (throws if imported in a browser context).
- `src/lib/auth/guards.ts` — `getCurrentProfile`, `requireUser`, `requireAdmin`, `requireOrgRole`.

## Planned Phase 1 Edge Functions
- `parse-whatsapp-post` — Extracts structured event fields from pasted WhatsApp text, flags missing fields, never auto-publishes.
- `send-selection-email` — Sends one transactional email per recipient (zero CC/BCC leaks).
