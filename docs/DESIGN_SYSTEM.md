# SkillSwap — Design System Specification

**Creative Direction:** Modern Editorial × Premium Fintech × Contemporary Learning Marketplace  
**Roll No:** `2601010023`

---

## 1. Color Tokens (`frontend/src/styles/tokens.css`)

### Core Surfaces & Palette
| Token | Value | Usage |
| --- | --- | --- |
| `--ss-bg-canvas` | `#F5F6F0` | Warm editorial paper page background |
| `--ss-bg-surface` | `#FFFFFF` | Primary elevated cards, sidebar, sheets, dialogs |
| `--ss-bg-elevated` | `#FCFCF9` | Subtle secondary strips (mobile switcher bar) |
| `--ss-bg-muted` | `#ECEFE7` | Interactive neutral chips, secondary surfaces |
| `--ss-bg-accent-soft` | `#E5EFE7` | Soft forest-tinted policy & feature badges |
| `--ss-bg-lime-soft` | `#ECF7DE` | Active selection & subtle editorial callouts |
| `--ss-bg-amber-soft` | `#FDF4E3` | Time-credit cost badges & rating displays |

### Brand & Typography Ink
| Token | Value | Usage |
| --- | --- | --- |
| `--ss-brand-primary` | `#163E32` | Primary CTAs, active sidebar pill, wallet card, roll badge |
| `--ss-brand-primary-hover` | `#0F2D24` | Primary button hover state |
| `--ss-accent-lime` | `#C8E6A4` | High-contrast accent against forest green surfaces |
| `--ss-credit-gold` | `#D6A453` | Time-credit coin emblem & star rating highlight |
| `--ss-credit-gold-ink` | `#8A5B14` | WCAG AA readable credit text on light surfaces |
| `--ss-ink-primary` | `#15251F` | Headings, card titles, primary numeric values |
| `--ss-ink-secondary` | `#536159` | Body descriptions, metadata, accessible subtitles |
| `--ss-ink-muted` | `#69776F` | Monospace IDs, timestamps, auxiliary hints |
| `--ss-border-subtle` | `#E0E5DE` | Card & toolbar hairlines |
| `--ss-border-strong` | `#C4CEC4` | Secondary buttons & dashed empty states |

### Semantic Status Tokens
| State | Ink Token | Surface Token | Border Token |
| --- | --- | --- | --- |
| **Success** | `--ss-success` (`#176B45`) | `--ss-success-bg` (`#E8F5EE`) | `--ss-success-border` (`#B8DFCA`) |
| **Error** | `--ss-danger` (`#B42318`) | `--ss-danger-bg` (`#FEF3F2`) | `--ss-danger-border` (`#FECDCA`) |
| **Warning** | `--ss-warning` (`#9A5B13`) | `--ss-warning-bg` (`#FEF7E6`) | `--ss-warning-border` (`#F5D99B`) |
| **Pending / Booked** | `--ss-pending` (`#1E4E8C`) | `--ss-pending-bg` (`#EDF4FC`) | `--ss-pending-border` (`#C2DAF5`) |
| **Completed** | `--ss-completed` (`#163E32`) | `--ss-completed-bg` (`#E5EFE7`) | `--ss-completed-border` (`#BDD5C6`) |
| **Cancelled** | `--ss-cancelled` (`#536159`) | `--ss-cancelled-bg` (`#EEF1EC`) | `--ss-cancelled-border` (`#D2D9CF`) |
| **Fully Booked** | `--ss-fully-booked` (`#7A4B12`) | `--ss-fully-booked-bg` (`#FDF4E3`) | `--ss-fully-booked-border` (`#EED4A0`) |

---

## 2. Typography

- **Display / Headings (`--ss-font-display`):** `Manrope`, `Plus Jakarta Sans`, system sans-serif fallback (`font-weight: 700–800`, tight tracking).
- **Body (`--ss-font-sans`):** `Inter`, system sans-serif fallback (`font-weight: 400–600`).
- **Monospace (`--ss-font-mono`):** `JetBrains Mono`, system monospace fallback for `Roll No: 2601010023`, booking IDs, and transaction IDs.
- **Numeric Discipline:** `.tabular-nums` (`font-variant-numeric: tabular-nums`) applied across all wallet balances, credit costs, active booking counters, and ledger rows.

---

## 3. Elevation, Radii & Focus System

- **Radii:** `--ss-radius-sm` (`0.5rem`), `--ss-radius-md` (`0.75rem`), `--ss-radius-card` (`1rem`), `--ss-radius-lg` (`1.25rem`), `--ss-radius-pill` (`9999px`).
- **Shadows:** Restrained layered ink shadows (`--ss-shadow-card`, `--ss-shadow-card-hover`, `--ss-shadow-elevated`).
- **Focus Ring (`--ss-focus-ring`):** Double-ring lime + forest outline applied via `:focus-visible` across buttons, links, inputs, selects, and textareas.
- **Z-Index Layers:** Sticky top header (`30`), mobile bottom navigation (`35`), modals/sheets (`50`), status toast (`60`).

---

## 4. Motion & Reduced-Motion Support

- **Interaction Timing:** `140ms–200ms` (`--ss-duration-fast: 140ms`, `--ss-duration-base: 200ms`) with standard easing `cubic-bezier(0.2, 0.8, 0.2, 1)`.
- **Micro-Interactions:** Subtle tab transition, card hover elevation, booking side/bottom sheet entrance, modal confirmation scales, and status banner slide-in.
- **Accessibility:** `@media (prefers-reduced-motion: reduce)` collapses transitions and animations to `0.01ms` and disables smooth scroll.

---

## 5. Custom Category SVG System (`CategoryArtwork.tsx`)

Original inline SVG illustrations with consistent `1.75px` forest strokes, `#C8E6A4` lime accents, and `#D6A453` gold highlights differentiate all eight categories (`Programming`, `Web & UI`, `Design`, `Developer Tools`, `Communication`, `Data & Analytics`, `Creative Arts`, `Career`) plus the `HeroExchangeIllustration` two-way peer credit graphic without external image dependencies.
