# Crewor — Agent Working Rules (`AGENTS.md`)

Every AI session **must** read this file and [`docs/TASKS.md`](./docs/TASKS.md) before making changes.

## Team
| GitHub | Area |
|---|---|
| `@fuzziecoder` | Database, RLS, auth, server logic, CI, deployment |
| `@tharun8571` | UI from design samples, screens, PWA, end-to-end tests |

At the start of each session:
1. Read `AGENTS.md` and `docs/TASKS.md`.
2. Run `git config user.name`, `git config user.email`, and `gh api user --jq .login`.
3. Never change or guess git identity.

## Branching, Commits & Tracking
- One task, one branch: `handle/CRW-012-short-title`.
- Claim the task in `docs/TASKS.md` before starting.
- Commit format: `feat(CRW-012): add apply button`.
- After every task, add **one new file** `docs/log/YYYY-MM-DD-HHmm-handle-CRW-012.md` with: prompt summary (2–3 lines), what changed, files, tests run and results, what is left, next step.
- Run `npm run build:docs` (or let CI run it on `main`) to regenerate `PROMPT.md`, `IMPLEMENTATION_DONE.md`, and `CONTRIBUTIONS.md`. **Never edit generated files by hand.**
- Never put passwords, keys, tokens, or personal data in logs.

## Stack & Architecture (Serverless Only)
- Next.js (App Router, TypeScript strict), Tailwind CSS v4, Vercel hosting.
- Single theme token file: `src/styles/theme.css` (Crewor Aurora theme).
- Supabase: Postgres, Auth, RLS, Storage, Realtime, Edge Functions, Cron & Queues.
- No separate backend server, Redis, or Celery.
- Email behind our own interface (`src/lib/email/`) using Resend.
- Validation with Zod. Tests with Vitest and Playwright. CI with GitHub Actions.

## Non-Negotiable Rules
1. Age 18+ only at launch.
2. Never ask for or store Aadhaar numbers or copies.
3. Ask for gender or full-length photos only when a role genuinely requires it, with a stated reason.
4. Workers never pay to apply.
5. Phone numbers remain hidden until the worker is selected and explicitly agrees.
6. Private Storage files use signed, expiring URLs.
7. Never commit secrets. `SUPABASE_SERVICE_ROLE_KEY` is strictly server-only. Keep `.env.example` current.
8. Bulk email never exposes recipients to each other. No scraping/automating personal WhatsApp.
9. Duplicate submits, retries, and concurrent edits must not cause double bookings (enforce with Postgres transactions/constraints).
10. Flag legal-review items in `docs/SECURITY.md`.
11. Enforce every permission in Postgres RLS — never only in the UI.
12. Never say something is done unless you ran it and verified tests/build pass.

## Definition of Done
Works on a mobile screen (`390×844`); RLS tested with allowed and denied users; tests and build pass; docs and log entry updated; reviewed and merged.
