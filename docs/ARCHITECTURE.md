# Architecture (`docs/ARCHITECTURE.md`)

Crewor is a **serverless, mobile-first Next.js PWA** backed exclusively by **Supabase** and hosted on **Vercel**.

```mermaid
flowchart LR
  User["Mobile / Desktop Browser (PWA)"]
  Next["Next.js App Router (Vercel)"]
  Auth["Supabase Auth"]
  DB["Supabase Postgres + RLS"]
  Storage["Supabase Storage (Signed URLs)"]
  RT["Supabase Realtime"]
  EF["Supabase Edge Functions"]
  Cron["Supabase Cron & Queues"]
  Email["Resend Email Provider"]

  User --> Next
  Next --> Auth
  Next --> DB
  Next --> Storage
  User <--> RT
  Next --> EF
  EF --> DB
  EF --> Email
  Cron --> EF
```

## Key Modules
- `src/app/` — App Router pages, layouts, PWA `manifest.ts`.
- `src/styles/theme.css` — Single source of truth for **Crewor Aurora** design tokens.
- `src/lib/supabase/` — Browser client, SSR server client, middleware session refresher, and strictly server-only admin client.
- `src/lib/auth/` — Session helpers and role guards (UI convenience only; Postgres RLS is the security boundary).
- `src/lib/validation/` — Zod schemas enforcing 18+ age, no-Aadhaar input rejection, and safe field validation.
- `supabase/migrations/` — Versioned SQL schema, triggers, and RLS policies.
- `supabase/functions/` — Edge Functions (WhatsApp import parser, single-recipient transactional emails).
- `public/brand/` — Pure vector SVG logo kit and PWA icons.
