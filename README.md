# SkillSwap

**Roll No: 2601010023**  
**Teach what you know. Learn what you need. Knowledge is the new currency.**

SkillSwap is a peer skill exchange and time-credit learning platform where every member can both teach skills as a mentor and book sessions as a learner using transparent, escrowed time credits.

---

## Core Capabilities

- **Public Workspace Access (No Auth Friction):** Opens directly into an isolated demo workspace backed by a cryptographically random `localStorage` workspace token (`x-workspace-token`). Switching between fictional demo members preserves the shared workspace; refreshing the browser preserves all persisted PostgreSQL state.
- **Skill Marketplace:** Browse, search, and filter peer skill offers with mentor ratings, credit costs, and open time slots.
- **Session Booking & Escrow:** Reserve an open slot; time credits move atomically into escrow until session completion or cancellation.
- **Credit Wallet & Ledger:** Inspect available credits, escrowed credits, mentor earnings, and an immutable transaction ledger.
- **My Sessions:** Track upcoming, completed, and cancelled sessions as both learner and mentor; complete sessions, cancel for automatic credit refund + slot release, and submit 1–5 star ratings.
- **Mentor Desk:** Publish new skill offers, pause/activate offers, and manage open teaching time slots.

---

## Repository Structure

```text
skillswap/
├── frontend/                 # React + Vite + TypeScript + Tailwind CSS v4 + Framer Motion
│   ├── src/
│   │   ├── components/       # Reusable UI & layout shell (including Roll No header & Member Switcher)
│   │   ├── pages/            # Route-level page views
│   │   ├── features/         # Feature modules (Marketplace, Wallet, Booking, Sessions, Mentor Desk)
│   │   ├── hooks/            # Workspace session, API state, and URL routing hooks
│   │   ├── services/         # Typed HTTP API client
│   │   ├── styles/           # Design tokens and Tailwind CSS theme
│   │   └── types/            # Frontend domain DTOs
│   ├── vercel.json           # Vercel SPA routing rewrites
│   └── .env.example
├── backend/                  # Node.js + Express + TypeScript + PostgreSQL (pg) + Zod
│   ├── src/
│   │   ├── domain/           # Pure deterministic credit/booking engine & invariants
│   │   ├── services/         # Transactional workspace service coordinating DB + domain
│   │   ├── routes/           # Express HTTP routers (/api/health, /api/workspace/*)
│   │   ├── db/               # pg pool, schema migrations, seed data, row-locked repository
│   │   ├── middleware/       # Workspace token parser, CORS, centralized error handler
│   │   ├── validation/       # Zod schemas for environment variables & HTTP payloads
│   │   └── tests/            # Vitest domain & service test suite
│   └── .env.example
└── docs/
    ├── REQUIREMENTS.md
    ├── ARCHITECTURE.md
    ├── TEST_MATRIX.md
    └── DEPLOYMENT.md
```

---

## Quick Start (Local Development)

### Prerequisites

- Node.js 20+ (verified on Node v26.13.1 / npm 12.2.3)
- PostgreSQL 15+ (local or hosted connection URL)

### 1. Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env with your PostgreSQL DATABASE_URL
npm ci
npm run db:migrate
npm run dev
```

### 2. Frontend Setup

```bash
cd frontend
cp .env.example .env
npm ci
npm run dev
```

### 3. Verify Builds & Tests

```bash
# Backend typecheck, unit tests, and build
cd backend
npm run typecheck
npm test
npm run build

# Frontend typecheck and production build
cd frontend
npm run typecheck
npm run build
```

---

## Documentation

- [Requirements Specification](docs/REQUIREMENTS.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [Test Matrix](docs/TEST_MATRIX.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
