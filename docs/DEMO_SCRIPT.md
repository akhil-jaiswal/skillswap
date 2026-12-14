# SkillSwap — Judge Demo Script (3-Minute Walkthrough)

**Roll No:** `2601010023`  
**Tagline:** *Knowledge is the new currency. Teach what you know. Learn what you need.*

---

## 0:00 – 0:25 | Public Entry, Identity & Marketplace
1. Open `http://localhost:5173` — zero login gate; isolated browser workspace (`x-workspace-token` in `localStorage`) initializes immediately in PostgreSQL.
2. Point out `Roll No: 2601010023` visible at the top across desktop and mobile, plus Light / Dark / System theme switcher and the **"How to demo"** quick guide.
3. Highlight the **18 skill offers** across 8 categories, **SkillMatch Recommendations**, and combined search + category + level + credit/rating sorting.

## 0:25 – 1:10 | Booking, Wallet Escrow & Persistence
1. Select **Sana Kapoor** (`10 cr`, fresh member) in the Demo Member Switcher.
2. Book a **3-credit** session (e.g., *Frontend Web Development*) using the 4-step booking sheet -> observe the real unique Booking ID receipt.
3. Open **Credit Wallet**:
   - Available balance is now **7**, Held is **3**, Ledger shows `BOOKING: -3 cr`.
   - Highlight **CreditGuard** segmented conservation bar (`Issued 60 = Wallets + Held + Reserve`, `All credits accounted for.`).
   - Click **Export CSV** to download Sana's formula-injection-safe ledger CSV.
4. Refresh the browser (`Cmd/Ctrl + R`) -> workspace token and `7 cr` balance persist from PostgreSQL.

## 1:10 – 1:55 | All 5 Booking Protections & Refund Intelligence
1. Switch to **Maya Lin** (`3 cr` available) -> 4- and 5-credit offers show **Insufficient Credits**.
2. Switch to **Devon Brooks** (`2/3` active bookings) -> book 1 more slot (`3/3`), then show a 4th booking is blocked; show **Your Offer** disables self-booking and **Figma UI/UX Design** displays **Fully Booked**.
3. Open **My Sessions** (Maya Lin) -> click **Cancel** on `booking-full-refund-demo` (≥ 2h before start) to inspect **Refund Intelligence** (full-refund deadline, countdown, `3 cr` full refund) -> confirm cancellation and see credits refunded + slot reopened.
4. Toggle **List / Calendar** in My Sessions to show the 7-day **Smart Calendar** excluding cancelled sessions.

## 1:55 – 2:45 | Mentor Desk Completion, Leaderboard & Rating
1. Switch to **Devon Brooks** -> open **Mentor Desk**.
2. Notice future bookings cannot be completed early (`Unavailable until session starts`), while `booking-started-recently` (*Excel and Data Analytics*, started 15m ago) is eligible.
3. Click **Complete & Earn 2 cr** -> Devon receives `+2` credits (`EARNING` ledger entry) and climbs the **Demo Workspace Mentor Leaderboard**.
4. Switch to **Elena Vance** -> **My Sessions** -> rate `booking-started-recently` **5/5** -> return to **Marketplace** to see the updated live average rating.
5. Click **Reset Demo** anytime to cleanly reset only the current browser's isolated workspace.
