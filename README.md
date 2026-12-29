# Crewor

Mobile-first installable PWA replacing WhatsApp-based event staffing in India. Agencies post requirements, workers apply in one tap, confirmed crew join private event groups, check in via QR, track issues, and track payments.

## Quick Start
```bash
npm install
cp .env.example .env.local
# Fill in NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
npm run dev
```

## Scripts
| Command | Purpose |
|---|---|
| `npm run dev` | Start Next.js development server |
| `npm run build` | Production build |
| `npm run lint` | ESLint check |
| `npm run typecheck` | TypeScript strict check |
| `npm run test` | Run Vitest unit tests |
| `npm run test:e2e` | Run Playwright mobile-first E2E tests |
| `npm run build:docs` | Regenerate `PROMPT.md`, `IMPLEMENTATION_DONE.md`, `CONTRIBUTIONS.md` |

## Documentation
- Working rules: [`AGENTS.md`](./AGENTS.md)
- Tasks: [`docs/TASKS.md`](./docs/TASKS.md)
- Architecture: [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)
- User flows: [`docs/USERFLOW.md`](./docs/USERFLOW.md)
- Database & RLS: [`docs/DATABASE.md`](./docs/DATABASE.md)
- API & Edge Functions: [`docs/API.md`](./docs/API.md)
- Security & legal flags: [`docs/SECURITY.md`](./docs/SECURITY.md)
- Testing: [`docs/TESTING.md`](./docs/TESTING.md)
- Deployment: [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md)
- Design tokens: [`design/TOKENS.md`](./design/TOKENS.md)
