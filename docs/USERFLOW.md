# User Flows (`docs/USERFLOW.md`)

## Worker
```mermaid
flowchart TD
  A["Open shared link / Browse events"] --> B["Sign in & complete 18+ profile once"]
  B --> C["Tap Apply (within open window)"]
  C --> D["Receive Offer"]
  D -->|"Accept (atomic seat check)"| E["Confirmed & Join Private Event Group"]
  D -->|"Decline"| F["Slot remains open"]
  E --> G["Event day: Show QR Pass for Check-in / Check-out"]
  E --> H["Report issue with photo"]
  G --> I["View agreed pay, status, or raise dispute"]
```

## Agency (Owner / Recruiter / Event Manager)
```mermaid
flowchart TD
  A["Onboard Agency"] --> B["Manual Admin Verification"]
  B --> C["Paste WhatsApp post or fill form"]
  C --> D["Review flagged missing fields & Publish"]
  D --> E["Share link back to WhatsApp"]
  E --> F["Shortlist / Select / Waitlist / Reject applicants"]
  F --> G["Assign Team Leader & manage Roster"]
  G --> H["Monitor Attendance, Issues & Mark Payment Status"]
```

## Team Leader
```mermaid
flowchart TD
  A["Open My Team"] --> B["Scan Worker QR Pass (duplicate blocked)"]
  B --> C["Log correction if needed (audited)"]
  A --> D["Triage / Update assigned Issues"]
```

## Platform Admin
```mermaid
flowchart TD
  A["Review pending Agency"] --> B["Verify or Suspend"]
  B --> C["Audit reports & moderation"]
```
