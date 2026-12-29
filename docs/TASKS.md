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
| `CRW-007` | 0 | `@tharun8571` | todo | — | Expand reusable UI component kit (bottom pill nav, status badges, filter chips, empty/loading/error states) beyond the Phase 0 starter shell |

## Phase 1 — MVP
| ID | Phase | Owner | Status | Blockers | Task |
|---|---|---|---|---|---|
| `CRW-008` | 1 | `@fuzziecoder` | todo | `CRW-005` | Migration & RLS for `venues`, `events`, `positions`, `shifts`, `benefits`, verified-only publish, server apply-window guard |
| `CRW-009` | 1 | `@tharun8571` | todo | `CRW-007`, `CRW-006` | Public landing, event list with filters, event detail, sign-in screens (mobile-first) |
| `CRW-010` | 1 | `@fuzziecoder` | todo | `CRW-006`, `CRW-008` | Agency onboarding + admin verification actions & `Resend` email provider interface |
| `CRW-011` | 1 | `@tharun8571` | todo | `CRW-007`, `CRW-010` | Agency onboarding UI, dashboard, and Admin verification panel |
| `CRW-012` | 1 | `@fuzziecoder` | todo | `CRW-008` | Edge Function `parse-whatsapp-post` (extract fields, flag missing, manual fallback, never auto-publish) |
| `CRW-013` | 1 | `@tharun8571` | todo | `CRW-011`, `CRW-012` | Agency create/import event UI (review flagged fields → publish) + shareable link |
| `CRW-014` | 1 | `@fuzziecoder` | todo | `CRW-008` | Migration & RPCs for `applications`, `application_history`, `offers`, `assignments` (atomic accept, no overbooking), `teams` |
| `CRW-015` | 1 | `@tharun8571` | todo | `CRW-009`, `CRW-014` | Worker profile, 1-tap apply, my applications, offers (accept/decline), my schedule |
| `CRW-016` | 1 | `@tharun8571` | todo | `CRW-011`, `CRW-014` | Agency applicants pipeline (bulk actions) + manual roster & team leader assignment |
| `CRW-017` | 1 | `@fuzziecoder` | todo | `CRW-010`, `CRW-014` | Selection email Edge Function (single recipient per send) + in-app `notifications` |
| `CRW-018` | 1 | `@fuzziecoder` | todo | `CRW-014` | Migration & RLS for `channels`, `messages` (private Storage signed URLs), Realtime setup |
| `CRW-019` | 1 | `@tharun8571` | todo | `CRW-015`, `CRW-018` | Private event group UI (announcements, photos, venue map link, dress code, benefits, team leader) |
| `CRW-020` | 1 | `@fuzziecoder` | todo | `CRW-014` | Migration & RPCs for `attendance` (unique check-in, logged corrections), `incidents` + history, `payments` + dispute flow |
| `CRW-021` | 1 | `@tharun8571` | todo | `CRW-019`, `CRW-020` | Worker QR pass & issue report UI; Team leader view & QR scanner; Agency attendance, issues, payments UI |
| `CRW-022` | 1 | `@tharun8571` | todo | `CRW-021` | Playwright E2E suite covering all 10 Phase 1 acceptance tests + full wedding catering journey |
| `CRW-023` | 1 | `@fuzziecoder` | todo | `CRW-020` | RLS audit across all tables (allowed + denied tests) + production checklist in `docs/DEPLOYMENT.md` |
