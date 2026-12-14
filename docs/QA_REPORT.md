# SkillSwap — Final QA & Official Self-Test Verification Report

**Application:** SkillSwap  
**Roll No:** `2601010023`  
**Database:** PostgreSQL 17 (`skillswap` / `skillswap_test`)  
**Total Automated Tests Passed:** **34 / 34 passed, 0 failed**

---

## 1. Official Self-Test Scenarios (01–14) — Independent Verification

| # | Official Scenario | Verification Source | Observed Result |
| --- | --- | --- | --- |
| **01** | Book 3-credit session with balance 10 → balance becomes 7 | `domain.test.ts` (`ST-01`), `api.test.ts` (`API-03`), `postgres.integration.test.ts` (`PG-02`), Playwright (`E2E-03`) | **PASS** — Wallet becomes `7`, held `3`, `BOOKING: -3` recorded |
| **02** | Book 5-credit session with balance 4 → rejected | `domain.test.ts` (`ST-02`) | **PASS** — Rejected with `INSUFFICIENT_CREDITS` (409), state unchanged |
| **03** | Attempt self-booking → rejected | `domain.test.ts` (`ST-03`), `postgres.integration.test.ts` (`PG-03`) | **PASS** — Rejected with `SELF_BOOKING_FORBIDDEN` (400), DB rolled back |
| **04** | Attempt booking an occupied slot → rejected | `domain.test.ts` (`ST-04`), `postgres.integration.test.ts` (`PG-04`) | **PASS** — Rejected with `SLOT_NOT_OPEN` (409) |
| **05** | Attempt a fourth active booking → rejected | `domain.test.ts` (`ST-05`) | **PASS** — Rejected with `MAX_ACTIVE_BOOKINGS_REACHED` (409) |
| **06** | Attempt overlapping bookings → rejected | `domain.test.ts` (`ST-06`), `domain.test.ts` (`B-09`) | **PASS** — Rejected with `TIME_SLOT_OVERLAP` / `MENTOR_TIME_CONFLICT` (409) |
| **07** | Cancel 5 hours before start, cost 3 → refund 3 | `domain.test.ts` (`ST-07`), `postgres.integration.test.ts` (`PG-09`), Playwright (`E2E-03`) | **PASS** — Full `3`-credit `REFUND` issued, slot reopened |
| **08** | Cancel 1 hour before start, cost 3 → refund 1 | `domain.test.ts` (`ST-08`), `postgres.integration.test.ts` (`PG-06`) | **PASS** — `1`-credit `REFUND` issued, `2` retained in `cancellationReserve` |
| **09** | Cancel completed session → rejected | `domain.test.ts` (`ST-09`) | **PASS** — Rejected with `INVALID_BOOKING_TRANSITION` (409) |
| **10** | Complete session before start → rejected | `domain.test.ts` (`ST-10`), UI pre-start lock (`MySessions` & `MentorDesk`) | **PASS** — Rejected with `SESSION_NOT_STARTED` (409) |
| **11** | Complete session after start → mentor receives credits | `domain.test.ts` (`ST-11`), `postgres.integration.test.ts` (`PG-06`, `PG-09`), Playwright (`E2E-04`, `E2E-05`) | **PASS** — Mentor receives `EARNING`, escrow cleared, leaderboard updated |
| **12** | Rate a completed session twice → second rating rejected | `domain.test.ts` (`ST-12`) | **PASS** — Second attempt rejected with `RATING_ALREADY_EXISTS` (409) |
| **13** | Create offer without any slot → rejected | `domain.test.ts` (`ST-13`), `api.test.ts` (`API-04`) | **PASS** — Rejected with `OFFER_REQUIRES_SLOT` / `400 VALIDATION_ERROR` |
| **14** | Refresh browser → all data remains intact | `postgres.integration.test.ts` (`PG-02`), Playwright (`E2E-03`, `E2E-05`) | **PASS** — `localStorage` workspace token & PostgreSQL snapshot persist across reload & fresh pool |

---

## 2. Additional Boundary, Concurrency & PostgreSQL Cases

- **Exact 2-hour refund boundary (`msUntilStart === 7,200,000`):** Full refund (`3/3`) verified in `domain.test.ts`, `enhancements.test.ts`, and `postgres.integration.test.ts` (`PG-09`).
- **One millisecond inside late window (`7,199,999 ms`):** Late refund (`1/3`) + reserve (`2`) verified in `domain.test.ts` and `enhancements.test.ts`.
- **Zero-credit refund (cost 1 late cancellation):** `REFUND: 0` ledger entry recorded and `cancellationReserve += 1` verified in `domain.test.ts` and `postgres.integration.test.ts` (`PG-09`).
- **Concurrent double booking of same slot:** `Promise.allSettled` in `postgres.integration.test.ts` (`PG-04`) serialized via `SELECT ... FOR UPDATE` (1 `BOOKED`, 1 `SLOT_NOT_OPEN`).
- **Concurrent credit overspending:** `Promise.allSettled` in `postgres.integration.test.ts` (`PG-05`) prevented negative balance (`INSUFFICIENT_CREDITS`).
- **Duplicate completion & duplicate cancellation:** Rejected (`409`) in `domain.test.ts` and `postgres.integration.test.ts` (`PG-09`).
- **Unauthorized workspace access:** Missing/malformed `x-workspace-token` rejected (`400 INVALID_WORKSPACE_TOKEN`) over live HTTP in `postgres.integration.test.ts` (`PG-08`).
- **Workspace-specific reset:** Resetting token 1 preserves token 2 in PostgreSQL (`PG-07` & Playwright `E2E-05`).
- **Ledger reconciliation:** `assertWorkspaceInvariants` verifies `sum(balances) + held + reserve === members * 10` (`accountingDifference === 0`) after every mutation.

---

## 3. Browser & Responsive QA (Playwright against Live Express + PostgreSQL)

Executed `npx playwright test --reporter=list` against `http://localhost:5173` + `http://localhost:4000` + PostgreSQL 17:
- **5 / 5 Playwright specs passed (`15.9s`)**, zero console errors, zero uncaught page errors:
  - `E2E-01`: `Roll No: 2601010023` top visibility and zero horizontal overflow at `360px`, `390px`, `768px`, `1024px`, `1440px`.
  - `E2E-02`: Combined Marketplace search/filter/sort, Clear filters, Escape-to-close booking dialog, mobile bottom navigation.
  - `E2E-03`: `Book -> Debit -> Refresh -> Cancel -> Refund -> Slot released` + CreditGuard ledger reconciliation.
  - `E2E-04`: Mentor Desk offer creation, `Complete -> Earn -> Rate`, Marketplace rating update, 7 screenshots captured.
  - `E2E-05`: SkillMatch recommendations, Smart Calendar (`List/Calendar`, `Next week`, `Today`), Refund Intelligence, CSV Ledger download (`skillswap-ledger-maya-lin.csv`), Mentor Leaderboard update, Dark Mode persistence across reload, `"How to demo"` guide, and `Reset Demo`.
