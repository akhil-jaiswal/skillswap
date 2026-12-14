# SkillSwap — Test Matrix

This matrix defines verification coverage across domain unit tests, API integration tests, and UI end-to-end tests.

---

## 1. Domain Engine Unit Tests (Vitest — `backend/src/tests/domain.test.ts`)

| ID | Scenario | Expected Outcome | Status |
| --- | --- | --- | --- |
| `DOM-01` | Seed workspace creation | Creates 4 fictional members, initial seed ledger entries, offers, open slots, and balanced credit invariants | Planned / Implemented in Phase 1 |
| `DOM-02` | Book an open slot with sufficient credits | Moves `creditCost` from learner `availableCredits` to `escrowCredits`, sets slot `BOOKED`, creates `CONFIRMED` booking + `BOOKING_ESCROW` ledger entry | Planned / Implemented in Phase 1 |
| `DOM-03` | Prevent self-booking | Throws `DomainError (SELF_BOOKING_FORBIDDEN)` when `learnerId === offer.mentorId` | Planned / Implemented in Phase 1 |
| `DOM-04` | Prevent double-booking of already booked slot | Throws `DomainError (SLOT_NOT_OPEN)` on second attempt | Planned / Implemented in Phase 1 |
| `DOM-05` | Prevent booking with insufficient credits | Throws `DomainError (INSUFFICIENT_CREDITS)` when `availableCredits < creditCost` | Planned / Implemented in Phase 1 |
| `DOM-06` | Complete confirmed booking | Decrements learner `escrowCredits`, increments mentor `availableCredits`, marks `COMPLETED`, logs `BOOKING_RELEASE` & `MENTOR_EARNING`, preserves total workspace credits | Planned / Implemented in Phase 1 |
| `DOM-07` | Prevent duplicate booking completion | Throws `DomainError (INVALID_BOOKING_TRANSITION)` on second completion attempt | Planned / Implemented in Phase 1 |
| `DOM-08` | Cancel confirmed booking | Refunds `creditsEscrowed` to learner `availableCredits`, marks booking `CANCELLED`, reopens slot (`OPEN`), logs `BOOKING_REFUND` | Planned / Implemented in Phase 1 |
| `DOM-09` | Rate completed booking | Stores 1–5 star rating by learner; rejects non-completed booking, non-learner actor, and duplicate rating | Planned / Implemented in Phase 1 |
| `DOM-10` | Mentor Desk offer & slot lifecycle | Creates offer, toggles `ACTIVE`/`PAUSED`, adds open slot, deletes `OPEN` slot, blocks deleting `BOOKED` slot | Planned / Implemented in Phase 1 |

---

## 2. API & Persistence Tests (PostgreSQL + Express)

| ID | Scenario | Expected Outcome | Phase |
| --- | --- | --- | --- |
| `API-01` | `GET /api/health` | Returns `200 OK` with `{ status: "ok", database: "connected" }` when PostgreSQL is reachable | Phase 1 / Live DB |
| `API-02` | Workspace auto-bootstrap via `GET /api/workspace` | Missing token returns `400`; valid UUID creates isolated seeded workspace on first request and returns identical state on reload | Phase 1 / Live DB |
| `API-03` | Concurrent double-booking protection | Two parallel `POST /api/workspace/bookings` for same slot -> one `201 Created`, one `409 Conflict` via `SELECT ... FOR UPDATE` | Phase 2 |
| `API-04` | Validation error handling | Malformed payloads return `400` with structured Zod field errors | Phase 1 / Phase 2 |

---

## 3. End-to-End Browser Tests (Playwright)

| ID | Scenario | Viewport | Phase |
| --- | --- | --- | --- |
| `E2E-01` | `"Roll No: 2601010023"` visible at top of landing page without opening menu/footer | Desktop (1280x800) & Mobile (390x844) | Phase 2 / 3 |
| `E2E-02` | Workspace token generated in `localStorage`, persists across reload, shared across member switch | Desktop | Phase 2 / 3 |
| `E2E-03` | Full peer loop: Member A books Member B's offer -> switch to Member B -> complete session -> switch to Member A -> rate session | Desktop | Phase 2 / 3 |
| `E2E-04` | Booking cancellation refunds credits and reopens slot in Skill Marketplace | Desktop | Phase 2 / 3 |
| `E2E-05` | Mentor Desk offer creation & slot publishing reflects immediately in Marketplace | Mobile & Desktop | Phase 2 / 3 |
