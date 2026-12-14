# SkillSwap — Hackathon Submission Note

**Project Name:** SkillSwap  
**Roll No:** `2601010023`  
**Philosophy:** *Teach what you know. Learn what you need. Knowledge is the new currency.*

---

## What Was Built

SkillSwap is a peer skill exchange and time-credit learning marketplace where learners and mentors exchange 30- or 60-minute mentoring sessions backed by transparent, escrowed time credits in PostgreSQL.

- **Zero-Login Isolated Workspaces:** Each browser receives a cryptographically random `localStorage` workspace token (`x-workspace-token`) backed by versioned JSONB snapshots and `SELECT ... FOR UPDATE` row-level locking in PostgreSQL 17.
- **5 Mandatory Modules:** Skill Marketplace (18 offers across 6 demo members), Session Booking (all 5 domain guards + mentor conflict checks), Credit Wallet (`10 + sum(ledger)` + escrow + cancellation reserve), My Sessions (2-hour full vs `Math.floor(cost / 2)` late refund, 1–5 peer ratings), and Mentor Desk (30/60m offer creation with required future slots, chronological incoming bookings, post-start completion).
- **Competitive Enhancements & Differentiators:**
  - **SkillMatch Recommendations** (history + wanted-skill + affordability + conflict-free slot scoring, with discovery labels for new learners)
  - **Smart Calendar** (7-day commitment grid + mobile agenda, Prev/Today/Next week navigation, excluding cancelled sessions)
  - **CSV Ledger Export** (RFC 4180 + OWASP formula-injection safe)
  - **Demo Workspace Mentor Leaderboard** (ranked by completed sessions, earned credits, average rating, stable ID)
  - **Light / Dark / System Theme Mode** persisted in `localStorage`
  - **Refund Intelligence** (full-refund deadline + live countdown + full/late/current refund breakdown)
  - **CreditGuard** (segmented conservation distribution bar + real accounting difference check)
  - **Judge-Friendly Demo Guide** ("How to demo" dialog derived from live workspace state)
