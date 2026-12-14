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

Rather than scattering partial credit calculations across multiple tables or frontend state, SkillSwap persists each isolated workspace in a `workspaces` table:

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

Every mutation (`bookSession`, `cancelBooking`, `completeBooking`, `rateBooking`, `createOffer`, `toggleOfferStatus`, `createSlot`, `deleteSlot`, `resetWorkspace`) runs inside `WorkspaceRepository.mutateWorkspace()`:

1. Acquire a PostgreSQL client from `pg.Pool` and start a transaction (`BEGIN`).
2. Ensure the workspace row exists (inserting seeded fictional data on conflict do nothing if new).
3. Lock the row exclusively for the duration of the transaction: `SELECT version, state FROM workspaces WHERE token = $1 FOR UPDATE`.
4. Parse and validate the persisted snapshot with `WorkspaceStateSchema.parse(row.state)`.
5. Execute a **pure domain function** (`domain/engine.ts`) that validates invariants and returns a new immutable `WorkspaceState`.
6. Re-validate the output snapshot with `WorkspaceStateSchema.parse(nextState)` and increment `version`.
7. Persist `UPDATE workspaces SET version = $2, state = $3::jsonb, updated_at = NOW() WHERE token = $1`.
8. `COMMIT` on success or `ROLLBACK` on any validation/domain/database failure.

This guarantees:
- **Zero race conditions** (two simultaneous requests attempting to book the same slot serialize on `FOR UPDATE`; the second observes `BOOKED` and fails cleanly with `409 Conflict`).
- **Atomic escrow consistency** (credits never leak or duplicate between learner and mentor).
- **100% pure unit-testable domain engine** (zero DB mocks required to test every business invariant in `domain/engine.ts`).

---

## 3. Centralized Domain Model & Invariants

Located in `backend/src/domain/`:

| Entity | Key Fields | Core Invariants |
| --- | --- | --- |
| `Member` | `id`, `name`, `headline`, `availableCredits`, `escrowCredits`, `skillsOffered`, `skillsWanted` | `availableCredits >= 0`, `escrowCredits >= 0` |
| `Offer` | `id`, `mentorId`, `title`, `category`, `level`, `durationMinutes`, `creditCost`, `status` | `creditCost` in `[1..5]`, `status` in `ACTIVE \| PAUSED` |
| `TimeSlot` | `id`, `offerId`, `mentorId`, `startTime`, `endTime`, `status` | `endTime > startTime`, `status` in `OPEN \| BOOKED` |
| `Booking` | `id`, `offerId`, `slotId`, `mentorId`, `learnerId`, `creditsEscrowed`, `status`, `note` | `learnerId !== mentorId`, transitions only from `CONFIRMED` to `COMPLETED \| CANCELLED` |
| `LedgerEntry` | `id`, `memberId`, `type`, `amount`, `balanceAfter`, `escrowAfter`, `bookingId`, `description` | Append-only chronological history |
| `Rating` | `id`, `bookingId`, `mentorId`, `learnerId`, `score`, `comment` | Only for `COMPLETED` bookings, once per `bookingId`, `score` integer `1..5` |

### Credit Conservation Invariant
At all times within a workspace:
$$\sum_{m \in \text{Members}} (m.\text{availableCredits} + m.\text{escrowCredits}) = \text{Initial Seeded Total}$$
and
$$\sum_{m \in \text{Members}} m.\text{escrowCredits} = \sum_{b \in \text{Confirmed Bookings}} b.\text{creditsEscrowed}$$

---

## 4. API Surface

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Service health + PostgreSQL `SELECT 1` connectivity check |
| `GET` | `/api/workspace` | Fetch or auto-initialize isolated workspace snapshot for `x-workspace-token` |
| `POST` | `/api/workspace/reset` | Reset isolated workspace back to clean seeded demo data |
| `POST` | `/api/workspace/offers` | Publish a new skill offer as active member |
| `PATCH` | `/api/workspace/offers/:offerId/status` | Toggle offer `ACTIVE` / `PAUSED` |
| `POST` | `/api/workspace/offers/:offerId/slots` | Add an open teaching time slot |
| `DELETE` | `/api/workspace/slots/:slotId` | Delete an unbooked `OPEN` time slot |
| `POST` | `/api/workspace/bookings` | Book an open slot & lock credits in escrow |
| `POST` | `/api/workspace/bookings/:bookingId/complete` | Complete confirmed booking & release escrow to mentor |
| `POST` | `/api/workspace/bookings/:bookingId/cancel` | Cancel confirmed booking, refund learner & reopen slot |
| `POST` | `/api/workspace/bookings/:bookingId/rating` | Rate a completed session (1–5 stars + comment) |

---

## 5. Frontend Structure & Design Tokens

- **Design Tokens (`frontend/src/styles/tokens.css`):** Custom CSS properties for surface paper palette, typography, elevation, semantic credit states, and spacing, mapped into Tailwind CSS v4 `@theme`.
- **Workspace Persistence (`frontend/src/hooks/useWorkspace.ts`):** Generates and stores a cryptographic UUID token in `localStorage` (`skillswap_workspace_token`) and tracks the active demo member (`skillswap_active_member_id`) without altering workspace isolation.
- **SPA Routing (`frontend/vercel.json`):** Rewrites non-asset browser paths to `/index.html` for seamless client-side navigation.
