# SkillSwap — Production Deployment Guide

SkillSwap is prepared for split cloud deployment:
- **Source Code:** GitHub (`main` branch, lockfiles committed, zero secrets)
- **Database:** Hosted PostgreSQL (recommended: **Neon Serverless Postgres** with `sslmode=require`)
- **Backend API:** **Render** Web Service (`backend/`, `render.yaml`)
- **Frontend SPA:** **Vercel** Vite Deployment (`frontend/`, `vercel.json`)

---

## 1. Environment Variables (Exact Names)

### Backend (`backend/.env` / Render Environment)

| Variable | Required | Production Example | Purpose |
| --- | --- | --- | --- |
| `NODE_ENV` | Yes | `production` | Enables production error sanitization & logging |
| `PORT` | Yes | `4000` (Render sets automatically) | Express server listens on `0.0.0.0:$PORT` |
| `DATABASE_URL` | Yes | `postgresql://user:pass@ep-xyz.neon.tech/skillswap?sslmode=require` | Hosted PostgreSQL connection string (Neon / Render) |
| `DATABASE_SSL` | Yes | `true` | Enables PostgreSQL TLS (`rejectUnauthorized: false`) alongside `sslmode=require` auto-detection |
| `CORS_ORIGIN` | Yes | `https://skillswap.vercel.app` | Comma-separated allowed Vercel frontend origins |

### Frontend (`frontend/.env` / Vercel Environment)

| Variable | Required | Production Example | Purpose |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | Yes (prod) | `https://skillswap-backend.onrender.com` | Production Render backend origin (leave empty in local dev to use Vite `/api` proxy) |

---

## 2. Hosted PostgreSQL Setup (Neon) & Safe Migration

1. Create a Neon project and database (e.g. `skillswap`).
2. Copy the pooled or direct PostgreSQL connection string (`?sslmode=require`).
3. Run the idempotent schema migration once from `backend/` (or via Render's `preDeployCommand`):
   ```bash
   cd backend
   npm ci
   DATABASE_URL="postgresql://..." DATABASE_SSL=true npm run db:migrate
   ```
4. `npm run db:migrate` executes `CREATE TABLE IF NOT EXISTS workspaces ...` and `CREATE INDEX IF NOT EXISTS ...`. It **never** drops tables or deletes existing workspace rows.

---

## 3. Render Backend Deployment

A Blueprint configuration is included at the repository root in [render.yaml](file:///Users/akhiljaiswal/skillswap/render.yaml):

- **Root Directory:** `backend`
- **Build Command:** `npm ci && npm run build`
- **Pre-Deploy Command:** `npm run db:migrate`
- **Start Command:** `npm start` (executes `node dist/index.js`, bound to `0.0.0.0:$PORT`)
- **Health Check Path:** `/api/health`

After deployment, verify:
```bash
curl https://<your-render-service>.onrender.com/api/health
```
Expected response: `200 OK` with `"status":"ok"`, `"database":"connected"`, `"schemaReady":true`, `"rollNo":"2601010023"`.

---

## 4. Vercel Frontend Deployment

1. Import the GitHub repository in **Vercel** with:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Install Command:** `npm ci`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
2. Set `VITE_API_BASE_URL=https://<your-render-service>.onrender.com` in Vercel Environment Variables.
3. `frontend/vercel.json` rewrites all client-side paths (`/`, `/marketplace`, `/booking`, `/wallet`, `/sessions`, `/mentor`) to `/index.html`.
4. Copy the live Vercel production URL into Render's `CORS_ORIGIN` environment variable and redeploy/restart the backend service.
