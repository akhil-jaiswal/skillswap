# SkillSwap — Phase 2 Release Report

**Application:** SkillSwap  
**Roll No:** `2601010023`  
**Phase:** Master Build 02 — Database Activation, Transactional Core & Credit Engine  
**Release Gate Decision:** **GO**

---

## A. PostgreSQL Activation & Verification

- **Service Status:** `postgresql@17` (`17.12`) verified `started` via Homebrew (`~/Library/LaunchAgents/sh.brew.postgresql@17.plist`), listening on `localhost:5432`.
- **Database Connectivity:** Verified via `pg_isready -h localhost -p 5432` (`accepting connections`), `psql`, and `pg.Pool`. Databases created without modifying existing databases: `skillswap` (runtime) and `skillswap_test` (isolated integration testing).
- **Migration Result:** `npm run db:migrate` executed twice idempotently in `backend/`, creating and verifying `public.workspaces` (`token` PK, `version`, `state` JSONB, `created_at`, `updated_at`) and `idx_workspaces_updated_at`.
- **Live Health Endpoint Response:**
  ```json
  {
    "status": "ok",
    "service": "skillswap-backend",
    "rollNo": "2601010023",
    "database": "connected",
    "schemaReady": true
  }
  ```
- **Transaction Verification:** Verified against real PostgreSQL (`skillswap_test`) using `BEGIN` / `SELECT ... FOR UPDATE` / `COMMIT` / `ROLLBACK`. Concurrent double-booking attempts on the same slot serialized cleanly (1 `BOOKED`, 1 `SLOT_NOT_OPEN`); concurrent overspend attempts serialized cleanly (balance stayed `>= 0`, 1 `INSUFFICIENT_CREDITS`); failed mutations rolled back cleanly leaving `version` and `state` unchanged; committed state persisted across fresh `Pool` re-instantiation.

---

## B. Core Modules Status

| Module | Implemented | Verified | Remaining Issues |
| --- | --- | --- | --- |
| **Skill Marketplace** | Yes — 18 seeded offers across 6 members, durations 30/60m, credit costs 1–5, search by title/mentor/tag, category & level filters, credit cost & rating sorting, dynamic average rating & open future slot counts, fully booked indicator (`0` open future slots) | Yes — Domain tests, API tests, and Playwright E2E | None for Phase 2 scope (visual polish deferred to Phase 3) |
| **Credit Wallet** | Yes — `10 + sum(ledger amounts)` calculation, `BOOKING`/`REFUND`/`EARNING` ledger types, transaction ID & booking ref, escrow tracking, workspace accounting invariant | Yes — Domain invariant assertions, PostgreSQL integration, and Playwright E2E | None |
| **Session Booking** | Yes — All 5 booking blocks (insufficient credits, occupied/unavailable/past slot, max 3 active bookings, learner overlap, self-booking) + mentor conflict check (including mentor acting as learner elsewhere) | Yes — Domain tests, PostgreSQL concurrency & integration tests, and Playwright E2E | None |
| **My Sessions** | Yes — `BOOKED -> COMPLETED \| CANCELLED` lifecycle, learner-only cancellation with 2-hour full vs `Math.floor(cost / 2)` late refund & `cancellationReserve`, zero-credit refund ledger entry, released past slot unbookable, learner-only 1–5 rating on completed sessions | Yes — Domain boundary tests (`=== 2h`, `2h - 1ms`, cost 1 late = 0), PostgreSQL integration, and Playwright E2E | None |
| **Mentor Desk** | Yes — Create 30/60m offers (1–5 credits) requiring `>= 1` future slot, reject past/duplicate/overlapping mentor slots, toggle `ACTIVE`/`PAUSED`, mentor bookings sorted by start time, mentor-only post-start completion | Yes — Domain tests, API validation tests, PostgreSQL integration, and Playwright E2E | None |

---

## C. Automated Test Results Summary

- **Previous Phase 1 Baseline Tests:** All 13 baseline checks preserved and updated to Phase 2 authoritative rules (plus new scenarios).
- **Domain Engine Tests (`src/tests/domain.test.ts`):** 12 tests, **12 passed / 0 failed**.
- **Express API & Validation Tests (`src/tests/api.test.ts`):** 4 tests, **4 passed / 0 failed**.
- **Real PostgreSQL Integration Tests (`src/tests/postgres.integration.test.ts`):** 6 tests against `skillswap_test`, **6 passed / 0 failed**.
- **Playwright E2E Smoke Suite (`frontend/tests/e2e/skillswap.spec.ts`):** 1 full multi-viewport workflow test against live Express + PostgreSQL + Vite SPA, **1 passed / 0 failed**.
- **Overall Totals:** **23 / 23 automated test cases passed, 0 failed**.

---

## D. Financial Integrity (Seeded Workspace Baseline)

- **Total Issued Credits:** `60` (`6` fictional members × `10` initial credits)
- **Total Member Wallet Credits:** `47` (`Maya: 3`, `Arjun: 11`, `Elena: 10`, `Devon: 7`, `Liam: 6`, `Sana: 10`)
- **Total Held Credits:** `13` (`Maya: 3`, `Arjun: 3`, `Elena: 2`, `Devon: 3`, `Liam: 2`, `Sana: 0`)
- **Cancellation Reserve:** `0` (verified increasing appropriately on late cancellations in unit & PostgreSQL tests)
- **Accounting Difference:** `0` (`47 + 13 + 0 - 60 = 0`; enforced by `assertWorkspaceInvariants` on every mutation)

---

## E. Builds & Type Checking

- **Backend:** `npm run typecheck` (`tsc --noEmit`) passed; `npm run build` (`tsc -p tsconfig.json`) passed.
- **Frontend:** `npm run typecheck` (`tsc -b --noEmit`) passed; `npm run build` (`tsc -b && vite build`) passed.

---

## F. Local Development URLs

- **Frontend (Vite):** `http://localhost:5173`
- **Backend API (Express):** `http://localhost:4000`
- **Health Endpoint:** `http://localhost:4000/api/health`

---

## G. Known Blockers, Sandbox Behavior & Documented Assumptions

- **Documented Accounting Assumption:** Non-refundable portions of late cancellations (`creditCost - Math.floor(creditCost / 2)`) are tracked in `state.cancellationReserve` so total workspace credits remain strictly conserved (`wallets + held + reserve = members * 10`).
- **Documented Post-Start Cancellation Assumption:** Cancellation remains allowed only while a booking is in `BOOKED` status; cancelling `< 2 hours` before `startTime` (including after `startTime` if not yet completed) applies the late refund rule `Math.floor(creditCost / 2)` and returns the slot to `OPEN`, while past slots remain unbookable and excluded from available slot counts.
- **Runtime Environment Note:** Standard Sandbox Mode blocks local TCP port binding (`127.0.0.1:5432`, `4000`, `5173`), so live PostgreSQL integration tests (`npm run test:pg`) and Playwright browser smoke tests run outside the sandbox against local PostgreSQL 17.

---

## H. Git Checkpoint

- Phase 1 baseline committed on `main` (`3a02583`).
- Phase 2 verified baseline committed on `main` after final builds and test passes.
