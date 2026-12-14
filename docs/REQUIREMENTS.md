# SkillSwap — Functional & Non-Functional Requirements

**Application Name:** SkillSwap  
**Roll Number:** 2601010023  
**Philosophy:** *Teach what you know. Learn what you need. Knowledge is the new currency.*

---

## 1. Identity & Visibility Requirements

- **REQ-ID-01:** Display `"Roll No: 2601010023"` prominently at the top of the landing page on both desktop and mobile viewports. It must never be hidden inside a hamburger menu, dropdown, footer, or profile modal.
- **REQ-ID-02:** Display the SkillSwap brand title and product philosophy clearly in the main experience.

---

## 2. Access & Workspace Isolation Requirements

- **REQ-ACC-01:** No login, signup, password, or authentication gate. The landing page opens directly into the functional platform.
- **REQ-ACC-02:** Provide a **Demo Member Switcher** containing fictional demo members. Every member can operate as both a learner and a mentor.
- **REQ-ACC-03:** On first browser load, generate a cryptographically random workspace token (UUID v4) and persist it in `localStorage`.
- **REQ-ACC-04:** Send the workspace token on every API mutation and query (`x-workspace-token`) so each browser receives an isolated workspace.
- **REQ-ACC-05:** Switching demo members within a browser must reuse the existing workspace token and shared workspace state; browser refresh must preserve persisted PostgreSQL state.
- **REQ-ACC-06:** Seed fictional demo members, offers, open slots, historical/confirmed bookings, ledger entries, and ratings only—never expose real personal data.

---

## 3. Mandatory Product Modules

### 3.1 Skill Marketplace
- **REQ-MKT-01:** List active peer skill offers with mentor details, skill category, proficiency level, session duration, credit cost, mentor rating summary, and open slot count.
- **REQ-MKT-02:** Support search by keyword/tag and filtering by category, level, and open slot availability.
- **REQ-MKT-03:** Prevent a member from booking their own offer and indicate clearly when credits are insufficient or no slots remain open.

### 3.2 Credit Wallet
- **REQ-WAL-01:** Display active member's `availableCredits`, `escrowCredits`, total mentor earnings, and total learner spend.
- **REQ-WAL-02:** Render a chronological, immutable ledger of credit movements (`SEED_GRANT`, `BOOKING_ESCROW`, `BOOKING_REFUND`, `BOOKING_RELEASE`, `MENTOR_EARNING`).
- **REQ-WAL-03:** Enforce credit conservation invariant across the workspace: every credit booked, refunded, or released is accounted for by the domain engine.

### 3.3 Session Booking
- **REQ-BOK-01:** Allow selecting an open time slot for a chosen offer, reviewing the credit escrow impact, adding an optional learning note, and confirming the booking.
- **REQ-BOK-02:** Atomically lock the slot (`OPEN` -> `BOOKED`), deduct `creditCost` from learner's `availableCredits`, increment learner's `escrowCredits`, create a `CONFIRMED` booking, and append a `BOOKING_ESCROW` ledger entry.
- **REQ-BOK-03:** Reject double-booking of the same time slot, self-booking, paused offers, or insufficient credit balances with descriptive `4xx` domain errors.

### 3.4 My Sessions
- **REQ-SES-01:** Show all sessions involving the active member (as learner or mentor) with status filtering (`CONFIRMED`, `COMPLETED`, `CANCELLED`).
- **REQ-SES-02:** Support **Session Completion**: transition `CONFIRMED` -> `COMPLETED`, release escrowed credits from learner escrow to mentor `availableCredits`, and append settlement ledger entries. Block duplicate completion.
- **REQ-SES-03:** Support **Session Cancellation**: transition `CONFIRMED` -> `CANCELLED`, refund escrowed credits back to learner `availableCredits`, reopen the time slot (`BOOKED` -> `OPEN`), and append a `BOOKING_REFUND` ledger entry.
- **REQ-SES-04:** Support **Session Rating**: allow the learner of a `COMPLETED` session to submit a 1–5 star rating and review note once per booking, updating mentor aggregate rating metrics.

### 3.5 Mentor Desk
- **REQ-MNT-01:** Allow the active member to publish new skill offers (title, category, level, duration, credit cost, description, tags).
- **REQ-MNT-02:** Allow toggling offer visibility (`ACTIVE` <-> `PAUSED`).
- **REQ-MNT-03:** Allow adding new open time slots and deleting `OPEN` slots (blocking deletion of `BOOKED` slots).

---

## 4. Technical & Operational Requirements

- **REQ-OPS-01:** Backend implemented with Node.js, Express, TypeScript, Zod validation, and `pg` PostgreSQL driver.
- **REQ-OPS-02:** Provide `GET /api/health` verifying server uptime and PostgreSQL connectivity.
- **REQ-OPS-03:** Provide a database migration/initialization command (`npm run db:migrate`).
- **REQ-OPS-04:** Validate all required environment variables at startup and fail fast with clear error messages.
- **REQ-OPS-05:** Provide central error handling, structured error payloads, CORS configuration, `.env.example` templates, and `vercel.json` SPA routing configuration.
- **REQ-OPS-06:** Centralize all business rules in a pure, unit-testable backend domain engine—never duplicate credit calculation logic across UI components.
