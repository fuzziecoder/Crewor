# Deployment (`docs/DEPLOYMENT.md`)

## Environments
- **Frontend & Server Actions:** Vercel (Production requires **Vercel Pro** for commercial use; Hobby is non-commercial and limited to daily crons).
- **Database, Auth, Storage, Realtime, Edge Functions, Cron/Queues:** Supabase (recommended region: `ap-south-1` Mumbai).

## Required Environment Variables
Set these in Vercel (never commit values):
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only)
- `RESEND_API_KEY` (server-only)
- `EMAIL_FROM`
- `NEXT_PUBLIC_APP_URL`

## Initial Setup Checklist
1. Create Supabase project (`ap-south-1`).
2. Push migrations: `supabase db push`.
3. Enable Email (Magic Link / OTP) and Google OAuth providers in Supabase Auth.
4. Configure Redirect URLs to match `NEXT_PUBLIC_APP_URL`.
5. Connect GitHub repo to Vercel and verify CI passes before merging to `main`.
