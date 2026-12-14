# SkillSwap — Test Matrix

This matrix records implemented verification coverage across domain unit tests, API/validation tests, real PostgreSQL integration & concurrency tests, and Playwright end-to-end smoke tests.

---

## 1. Domain Engine Unit Tests (`backend/src/tests/domain.test.ts`)

| ID | Scenario | Expected Outcome |
| --- | --- | --- |
| `DOM-01` | Seed workspace structure | 6 fictional members (60 issued credits), 18 offers (costs 1–5, durations 30/60m), fully booked offer, invariant pass |
| `ST-01` | Book 3 credits with balance 10 | Learner balance becomes 7, held 3, `BOOKING` `-3` ledger entry, slot `BOOKED`, mentor not yet credited |
| `ST-02` | Book 5 credits with balance 4 | Rejected with `INSUFFICIENT_CREDITS` (409) |
| `ST-03` | Self-booking | Rejected with `SELF_BOOKING_FORBIDDEN` (400) |
| `ST-04` | Occupied slot booking | Rejected with `SLOT_NOT_OPEN` (409) |
| `ST-05` | Fourth active booking | Rejected with `MAX_ACTIVE_BOOKINGS_REACHED` (409) after 3 active `BOOKED` sessions |
| `ST-06` & `B-08` | Overlapping vs adjacent booking | Overlapping window rejected (`TIME_SLOT_OVERLAP`); adjacent `endA === startB` succeeds |
| `B-09` | Conflicting mentor commitment | Rejects slot/booking when mentor is already booked as mentor or learner (`MENTOR_TIME_CONFLICT`) |
| `ST-07`, `ST-08`, `B-01..03`, `B-06`, `B-12` | Cancellation rules & boundaries | >= 2h (including exact `=== 2h`) -> full refund; `< 2h` (including `2h - 1ms`) -> `Math.floor(cost / 2)` + reserve; cost 1 late -> `REFUND: 0` recorded; duplicate & non-learner cancel rejected |
| `ST-09..11`, `B-05`, `B-13` | Completion rules & boundaries | Cancel completed rejected; complete before or at start rejected (`SESSION_NOT_STARTED`); non-mentor complete rejected; post-start complete credits mentor via `EARNING`; duplicate complete rejected |
| `ST-12` & `B-04` | Rating rules | Rejects 0, 6, 3.5, wrong learner, and duplicate rating; dynamically recomputes offer average |
| `ST-13` & `B-07` | Mentor Desk & past slots | Offer without slots rejected; past slot creation/booking rejected; released past slot stays unavailable |

---

## 2. Express API & Validation Tests (`backend/src/tests/api.test.ts`)

| ID | Scenario | Expected Outcome |
| --- | --- | --- |
| `API-01` | `parseEnv` validation | Parses valid env vars and rejects invalid `DATABASE_URL` |
| `API-02` | `GET /api/health` | Returns `200` when connected (`rollNo: "2601010023"`) and `503` when DB check fails |
| `API-03` | Token isolation & HTTP lifecycle | Missing token -> `400`; token A booking/completion isolated from token B |
| `API-04` | Offer creation validation | Missing `initialSlots` or invalid duration `45` -> `400 VALIDATION_ERROR` |

---

## 3. PostgreSQL Integration & Concurrency Tests (`backend/src/tests/postgres.integration.test.ts`)

| ID | Scenario | Expected Outcome |
| --- | --- | --- |
| `PG-01` | Live Express `/api/health` against PostgreSQL | Returns `200`, `database: "connected"`, `schemaReady: true` |
| `PG-02` / `ST-14` | Persistence across pool/server restart | Brand new `Pool` & `PostgresWorkspaceRepository` loads committed state & version |
| `PG-03` | Rollback on failed domain mutation | Rejected mutation leaves PostgreSQL `version` and `state` unchanged |
| `PG-04` | Concurrent booking of same slot | `Promise.allSettled` yields 1 success + 1 `SLOT_NOT_OPEN` via `SELECT ... FOR UPDATE` |
| `PG-05` | Concurrent credit overspending | Parallel bookings exceeding 10 credits yield 2 successes + 1 `INSUFFICIENT_CREDITS`; balance `>= 0` |
| `PG-06` | Isolation & full cancel/complete/rate cycle | Separate workspace tokens remain isolated; accounting invariants hold |

---

## 4. Playwright End-to-End Smoke Suite (`frontend/tests/e2e/skillswap.spec.ts`)

| ID | Scenario | Viewport |
| --- | --- | --- |
| `E2E-01` | `"Roll No: 2601010023"` visible at top without opening menu/footer | Desktop (1280x800) & Mobile (390x844) |
| `E2E-02..05` | Marketplace search + booking -> Wallet debit -> Page reload persistence -> Cancel refund -> Mentor Desk completion -> Learner rating -> Marketplace average rating update | Desktop (1280x800) |
