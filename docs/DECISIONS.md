# Architecture & Product Decisions (`docs/DECISIONS.md`)

| Date | Decision | Reason | Decided By |
|---|---|---|---|
| 2026-12-29 | Serverless Next.js (Vercel) + Supabase only | Zero separate servers/Redis/Celery; RLS handles security at the database layer | `@fuzziecoder` |
| 2026-12-29 | **Crewor Aurora** theme (`#FFBDF0`, `#E7FF2E`, `#3FE652`, `#FFF7FB`, `#0A0A0A`) | Matches the approved logo background directly | User / Team |
| 2026-12-29 | Pure vector SVG wordmark (`miracle`-style paths) & 4-circle negative-space star mark | Zero external font dependency; renders identically everywhere | User / Team |
| 2026-12-29 | Separate `profile_contacts` table for phone numbers | Prevents accidental phone exposure in public/list queries | `@fuzziecoder` |
| 2026-12-29 | Separate task log files under `docs/log/` + `scripts/build-docs.mjs` | Prevents merge conflicts when two teammates work in parallel | `@fuzziecoder` |
| 2026-12-29 | Phase 1 uses stored Google Maps links first; interactive map discovery deferred to Phase 4 | Keeps Phase 1 MVP tight and free of map tile billing; approved with defaults | User / Team |
