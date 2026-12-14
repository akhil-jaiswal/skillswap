# SkillSwap — Deployment Guide

SkillSwap is designed for zero-friction split deployment:
- **Backend + PostgreSQL:** Render Web Service + Render Managed PostgreSQL
- **Frontend SPA:** Vercel Static / Vite deployment

---

## 1. Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Example / Default | Purpose |
| --- | --- | --- | --- |
| `NODE_ENV` | Yes | `production` | Controls runtime error detail & SSL/logging behavior |
| `PORT` | Yes | `4000` | Express server listening port (Render injects `PORT` automatically) |
| `DATABASE_URL` | Yes | `postgresql://user:pass@host:5432/skillswap` | PostgreSQL connection string |
| `DATABASE_SSL` | No | `true` (or `false` for local DB) | Enables TLS (`rejectUnauthorized: false`) for managed cloud PostgreSQL |
| `CORS_ORIGIN` | Yes | `https://skillswap.vercel.app` | Comma-separated allowed frontend origins (supports `*` or explicit URLs) |

### Frontend (`frontend/.env`)

| Variable | Required | Example / Default | Purpose |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | Yes (prod) | `https://skillswap-api.onrender.com` | Backend origin (leave empty in local dev to use Vite `/api` proxy or set `http://localhost:4000`) |

---

## 2. Database Initialization / Migration

Before starting the backend in any fresh environment, run:

```bash
cd backend
npm ci
npm run db:migrate
```

`npm run db:migrate` executes idempotent DDL to create the `workspaces` table and supporting updated-at index.

---

## 3. Render Backend Deployment

1. Create a **Render PostgreSQL** database and copy its **Internal Database URL** (or External URL).
2. Create a **Render Web Service** connected to the repository with:
   - **Root Directory:** `backend`
   - **Build Command:** `npm ci && npm run build`
   - **Pre-Deploy Command:** `npm run db:migrate`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Configure environment variables:
   - `NODE_ENV=production`
   - `DATABASE_URL=<Render PostgreSQL URL>`
   - `DATABASE_SSL=true`
   - `CORS_ORIGIN=<Your Vercel Frontend URL>`
4. Verify `GET https://<your-render-service>.onrender.com/api/health` returns `200 OK` with `"database":"connected"`.

---

## 4. Vercel Frontend Deployment

1. Import the repository in **Vercel** with:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
2. Set environment variable:
   - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com`
3. `frontend/vercel.json` ensures all client-side routes (`/marketplace`, `/wallet`, `/sessions`, `/mentor`) rewrite cleanly to `/index.html`.
4. Update Render's `CORS_ORIGIN` to include the final Vercel production URL (and preview URLs if needed), then redeploy/restart backend.
