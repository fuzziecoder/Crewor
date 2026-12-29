# Crewor — Task Tracker (`docs/TASKS.md`)

Claim a task here before starting work. Branch format: `handle/CRW-012-short-title`.

## Phase 0 — Foundation
| ID | Phase | Owner | Status | Blockers | Task |
|---|---|---|---|---|---|
| `CRW-001` | 0 | `@fuzziecoder` | done | — | Initialize Git repo, Next.js (App Router, TS strict), Tailwind v4, Zod, Vitest, Playwright, pinned deps, `.env.example` |
| `CRW-002` | 0 | `@tharun8571` | done | — | Save design samples under `design/`, create `design/TOKENS.md`, Crewor Aurora logo kit & `src/styles/theme.css` |
| `CRW-003` | 0 | `@fuzziecoder` | done | — | Create `AGENTS.md`, `CLAUDE.md`, `README.md`, all `docs/*.md`, and `scripts/build-docs.mjs` |
| `CRW-004` | 0 | `@fuzziecoder` | done | — | GitHub Actions CI workflow (lint, typecheck, unit, build, `build:docs`) and PR template |
| `CRW-005` | 0 | `@fuzziecoder` | done | — | Supabase project config, initial migration (`profiles`, `profile_contacts`, `organisations`, `memberships`, `audit_log`), RLS policies & tests |
| `CRW-006` | 0 | `@fuzziecoder` | done | — | Supabase Auth clients (browser, server, middleware, server-only admin), role guards, Zod 18+ & no-Aadhaar schemas |
| `CRW-007` | 0 | `@tharun8571` | done | — | Reusable Aurora UI component kit (`src/components/ui/primitives.tsx`) & mobile bottom pill nav (`src/components/layout/app-shell.tsx`) |

## Phase 1 — MVP
| ID | Phase | Owner | Status | Blockers | Task |
|---|---|---|---|---|---|
| `CRW-008` | 1 | `@fuzziecoder` | done | `CRW-005` | Migration & RLS for `venues`, `events`, `positions`, `shifts`, `benefits`, verified-only publish, server apply-window guard |
| `CRW-009` | 1 | `@tharun8571` | done | `CRW-007`, `CRW-006` | Public landing, event list with filters, event detail, sign-in screens (mobile-first) |
| `CRW-010` | 1 | `@fuzziecoder` | done | `CRW-006`, `CRW-008` | Email provider interface + Resend adapter (`src/lib/email/`), org onboarding validation |
| `CRW-011` | 1 | `@tharun8571` | done | `CRW-007`, `CRW-010` | Agency onboarding UI, dashboard, and Admin verification panel |
| `CRW-012` | 1 | `@fuzziecoder` | done | `CRW-008` | WhatsApp post parser (`src/lib/ai/parse-whatsapp.ts`) + Edge Function `parse-whatsapp-post` |
| `CRW-013` | 1 | `@tharun8571` | done | `CRW-011`, `CRW-012` | Agency WhatsApp import UI (review flagged fields → approve & publish) + shareable link |
| `CRW-014` | 1 | `@fuzziecoder` | done | `CRW-008` | Migration & atomic `accept_offer()` RPC for `applications`, `application_history`, `offers`, `assignments`, `teams` |
| `CRW-015` | 1 | `@tharun8571` | done | `CRW-009`, `CRW-014` | Worker profile, 1-tap apply, my applications, offers (accept/decline), my schedule |
| `CRW-016` | 1 | `@tharun8571` | done | `CRW-011`, `CRW-014` | Agency events/roster console links + status tracking |
| `CRW-017` | 1 | `@fuzziecoder` | done | `CRW-010`, `CRW-014` | Edge Function `send-selection-email` (single recipient per send) + `notifications` table |
| `CRW-018` | 1 | `@fuzziecoder` | done | `CRW-014` | Migration & RLS for `channels`, `messages` (private Storage paths), `can_access_event_group()` |
| `CRW-019` | 1 | `@tharun8571` | done | `CRW-015`, `CRW-018` | Private event group UI (announcements, venue map link, briefing, messaging) |
| `CRW-020` | 1 | `@fuzziecoder` | done | `CRW-014` | Migration & RLS for `attendance` (unique check-in, audited corrections), `incidents` + history, `payments` + dispute |
| `CRW-021` | 1 | `@tharun8571` | done | `CRW-019`, `CRW-020` | Worker QR pass & issue report UI; Team leader view & QR scanner; Payments & dispute UI |
| `CRW-022` | 1 | `@tharun8571` | done | `CRW-021` | Playwright E2E mobile journey test (`tests/e2e/phase1-acceptance.spec.ts`) |
| `CRW-023` | 1 | `@fuzziecoder` | done | `CRW-020` | Phase 1 RLS audit unit tests + `supabase/tests/phase1_rls.sql` |
