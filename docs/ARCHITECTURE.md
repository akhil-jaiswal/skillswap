# SkillSwap — System Architecture

## 1. Architectural Overview

SkillSwap uses a **clean client-server architecture** designed for hackathon speed without sacrificing transactional integrity or testability:

- **Frontend (`frontend/`):** React 19 + Vite + TypeScript SPA styled with Tailwind CSS v4 custom design tokens, Lucide icons, and Framer Motion transitions. Deployed to Vercel with SPA history fallback.
- **Backend (`backend/`):** Node.js + Express 5 + TypeScript REST API using Zod for runtime schema validation and `pg` for PostgreSQL persistence. Deployed to Render.
- **Database (`PostgreSQL`):** Authoritative persistent store holding versioned JSONB workspace snapshots keyed by browser workspace token.

```text
+----------------------------------+         HTTPS + x-workspace-token         +-----------------------------------+
|      Frontend SPA (Vercel)       | ----------------------------------------> |    Express REST API (Render)      |
|  React + Tailwind + FramerMotion |                                           |  Validation (Zod) -> Service      |
|  localStorage workspace_token    | <---------------------------------------- |  Pure Domain Engine -> Repository |
+----------------------------------+             JSON WorkspaceState           +-----------------------------------+
                                                                                                 |
                                                                                   BEGIN / SELECT FOR UPDATE / COMMIT
                                                                                                 v
                                                                               +-----------------------------------+
                                                                               |     PostgreSQL (pg JSONB)         |
                                                                               |   workspaces(token, version,      |
                                                                               |              state, timestamps)   |
                                                                               +-----------------------------------+
```

---

## 2. Authoritative State & Concurrency Model

Each isolated browser workspace is persisted in PostgreSQL:

```sql
CREATE TABLE IF NOT EXISTS workspaces (
  token VARCHAR(64) PRIMARY KEY,
  version INTEGER NOT NULL DEFAULT 1,
  state JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### Transactional Mutation Pipeline

Every mutation (`bookSession`, `cancelBooking`, `completeBooking`, `rateBooking`, `createOffer`, `toggleOfferStatus`, `createSlot`, `deleteSlot`, `resetWorkspace`) runs inside `PostgresWorkspaceRepository.mutateWorkspace()`:

1. Acquire a PostgreSQL client from `pg.Pool` and start a transaction (`BEGIN`).
2. Ensure the workspace row exists (`INSERT ... ON CONFLICT DO NOTHING` using seeded relative timestamps).
3. Lock the workspace row exclusively (`SELECT version, state FROM workspaces WHERE token = $1 FOR UPDATE`).
4. Parse and validate the persisted snapshot with `WorkspaceStateSchema.parse(row.state)`.
5. Execute a **pure domain function** (`domain/engine.ts`) that enforces all business rules, updates state immutably, and validates accounting invariants (`assertWorkspaceInvariants`).
6. Re-validate the output snapshot with `WorkspaceStateSchema.parse(nextState)` and increment `version`.
7. Persist `UPDATE workspaces SET version = $2, state = $3::jsonb, updated_at = NOW() WHERE token = $1`.
8. `COMMIT` on success or `ROLLBACK` on any validation, domain, or database error (leaving persisted state unchanged).

---

## 3. Centralized Domain Model & Invariants

Located in `backend/src/domain/`:

| Entity | Key Fields | Core Invariants |
| --- | --- | --- |
| `Member` | `id`, `name`, `headline`, `availableCredits`, `escrowCredits`, `skillsOffered`, `skillsWanted` | `availableCredits === 10 + sum(member ledger amounts)` and `>= 0` |
| `Offer` | `id`, `mentorId`, `mentorName`, `title`, `category`, `level`, `durationMinutes`, `creditCost`, `status` | `durationMinutes` in `{30, 60}`, `creditCost` in `[1..5]`, requires `>= 1` future slot on creation |
| `TimeSlot` | `id`, `offerId`, `mentorId`, `startTime`, `endTime`, `status` | `endTime - startTime === durationMinutes * 60s`, future-only creation, non-overlapping per mentor |
| `Booking` | `id`, `offerId`, `slotId`, `mentorId`, `learnerId`, `skillTitle`, `creditCost`, `startTime`, `endTime`, `status`, `note` | `learnerId !== mentorId`, max 3 active `BOOKED` per learner, non-overlapping learner & mentor windows, `BOOKED -> COMPLETED \| CANCELLED` |
| `LedgerEntry` | `id`, `memberId`, `bookingId`, `type`, `amount`, `balanceAfter`, `escrowAfter`, `description`, `createdAt` | Types: `BOOKING` (`< 0`), `REFUND` (`>= 0`), `EARNING` (`> 0`) |
| `Rating` | `id`, `bookingId`, `offerId`, `mentorId`, `learnerId`, `score`, `comment` | Learner-only on `COMPLETED` bookings, once per `bookingId`, integer `1..5` |

### Credit Conservation & Cancellation Reserve Design

Each fictional member begins with `10` initial credits (`initialCreditsPerMember = 10`) without redundant seed ledger rows, so every member's balance equals:
$$\text{balance}(m) = 10 + \sum_{e \in \text{Ledger}(m)} e.\text{amount}$$

Across the entire workspace:
$$\sum_{m \in \text{Members}} m.\text{availableCredits} + \sum_{b \in \text{BOOKED}} b.\text{creditCost} + \text{cancellationReserve} = |\text{Members}| \times 10$$

**Cancellation & Late Refund Design Assumptions:**
- Only the booking's learner may cancel a `BOOKED` session (`BOOKED -> CANCELLED`).
- If server `now` is at least 2 hours (`7,200,000 ms`) before `booking.startTime`, `refund = creditCost` (100%).
- Otherwise (including if a `BOOKED` session is cancelled less than 2 hours before start or while still `BOOKED` after start), `refund = Math.floor(creditCost / 2)` and the retained remainder (`creditCost - refund`) is credited to an auditable `cancellationReserve` so credits are never destroyed or created.
- A `REFUND` ledger entry is always appended, even when `refund = 0` (e.g., late cancellation of a 1-credit session).
- The slot returns to `OPEN`, while past slots remain unbookable and excluded from available future slot counts.

**Session Completion Design:**
- Only the booking's mentor may mark a `BOOKED` session `COMPLETED`, and only strictly after `booking.startTime` (`now > startTime`).
- Completion releases held credits to the mentor via an `EARNING` ledger entry (`+creditCost`).

---

## 4. API Surface

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Service health + PostgreSQL `SELECT 1` connectivity check |
| `GET` | `/api/workspace` | Fetch or auto-initialize isolated workspace snapshot for `x-workspace-token` |
| `POST` | `/api/workspace/reset` | Reset isolated workspace back to clean seeded demo data |
| `POST` | `/api/workspace/offers` | Publish a new 30/60m skill offer with at least one future slot |
| `PATCH` | `/api/workspace/offers/:offerId/status` | Toggle offer `ACTIVE` / `PAUSED` |
| `POST` | `/api/workspace/offers/:offerId/slots` | Add a non-overlapping future teaching slot |
| `DELETE` | `/api/workspace/slots/:slotId` | Delete an unbooked `OPEN` time slot |
| `POST` | `/api/workspace/bookings` | Book an open future slot (all 5 blocks + mentor conflict check) |
| `POST` | `/api/workspace/bookings/:bookingId/complete` | Complete started `BOOKED` session & transfer held credits to mentor |
| `POST` | `/api/workspace/bookings/:bookingId/cancel` | Cancel `BOOKED` session, refund learner per 2h policy, retain remainder in reserve |
| `POST` | `/api/workspace/bookings/:bookingId/rating` | Rate a completed session (1–5 stars + comment) |
