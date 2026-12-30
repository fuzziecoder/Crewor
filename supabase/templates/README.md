# Crewor Email Templates

Uses the **official Crewor wordmark PNGs** (`public/brand/crewor-wordmark-dark.png` & `crewor-wordmark-light.png`) exported from the official vector SVGs so Gmail, Outlook, and Apple Mail display the real logo reliably.

> Before deploying, replace `https://crewor.in/brand/...` inside each HTML file if your production domain differs.

## Two Distinct Designs
- **Shared Auth & Volunteer (`Crew Member`)** — Light `#F5F6F7` canvas, **Aurora top accent bar**, **official dark Crewor wordmark**, `#DCFCE7` soft mint pill, `#1A1E1F` obsidian button.
- **Organisation (`Agency`)** — Executive **`#1A1E1F` dark obsidian header**, **official white Crewor wordmark**, `ORGANISATION` mint badge, Aurora bottom line, clean white card.

## Template List (11 Templates)

### Shared Auth & Security
| File | Provider | Subject |
|---|---|---|
| `confirm-signup.html` | Supabase Auth | `Confirm your email address — Crewor` |
| `reset-password.html` | Supabase Auth | `Reset your password — Crewor` |
| `magic-link.html` | Supabase Auth | `Your Crewor sign-in link` |
| `email-change.html` | Supabase Auth | `Confirm your new email — Crewor` |
| `new-login-alert.html` | Resend | `New sign-in to your Crewor account` |

### Volunteer (`Crew Member`)
| File | Provider | Subject |
|---|---|---|
| `welcome-volunteer.html` | Resend | `Welcome to Crewor, {{name}}! Find your next shift` |
| `event-selection-offer.html` | Resend (`sendIndividually`) | `You're selected for {{event_title}}!` |

### Organisation (`Agency`)
| File | Provider | Subject |
|---|---|---|
| `welcome-organisation.html` | Resend | `Welcome to Crewor for Organisations, {{org_name}}` |
| `agency-verified.html` | Resend | `{{org_name}} is now verified on Crewor!` |
| `new-applicant-alert.html` | Resend | `New application for {{event_title}}` |
| `event-published-agency.html` | Resend | `{{event_title}} is now live on Crewor` |

## Preview All Templates
Open [`preview.html`](./preview.html) directly in your browser (or run `start E:\crewor\supabase\templates\preview.html` in PowerShell) to preview every email in **Desktop** and **Mobile (390px)** view with the real official logos.
