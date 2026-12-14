# SkillSwap — Midnight Spatial Design System Specification

**Creative Direction:** Minimal Spatial UI × Subtle Frosted Glass × Futuristic Interactive Companion  
**Default Theme:** `dark` (`data-theme="dark"` — Midnight Spatial), with Light / Dark / System switching persisted in `localStorage` (`skillswap_theme_preference`) and optional Reduced Motion preference (`skillswap_reduced_motion`).  
**Roll No:** `2601010023`

---

## 1. Color Tokens (`frontend/src/styles/tokens.css`)

### Midnight Spatial Palette (`:root[data-theme='dark']`)
| Token | Value | Usage |
| --- | --- | --- |
| `--ss-bg-canvas` | `#080F1D` | Deep midnight spatial background with restrained cyan & violet ambient radial highlights |
| `--ss-bg-surface` | `rgba(16, 29, 48, 0.84)` | Primary glass surfaces (`.ss-glass`), sticky top header, mobile bottom bar |
| `--ss-bg-surface-2` | `rgba(10, 20, 36, 0.78)` | Recessed form fields, dropdowns, summary containers, SwapBot bubbles |
| `--ss-bg-elevated` | `#16243A` | Primary KPI cards, skill cards, CreditGuard panel, modals, SwapBot panel |
| `--ss-ink-primary` | `#F4F8FF` | Headings and high-contrast values |
| `--ss-ink-secondary` | `#A8C0D6` | Supporting labels and descriptions |
| `--ss-accent-cyan` | `#55E5DF` | Spatial highlight, active navigation icon, SwapBot eyes, credit highlights |
| `--ss-accent-violet` | `#818CF8` | Secondary accent, cancellation reserve bar, secondary CTAs |
| `--ss-credit-gold` | `#F2C66D` | Credit emblem, held credits, star ratings |
| `--ss-border-subtle` | `rgba(160, 190, 220, 0.14)` | Minimal subtle container borders |

### Light Mode Companion (`:root`)
| Token | Value | Usage |
| --- | --- | --- |
| `--ss-bg-canvas` | `#F4F7FB` | Crisp daylight editorial canvas |
| `--ss-bg-surface` | `rgba(255, 255, 255, 0.9)` | Top header & mobile bar |
| `--ss-bg-surface-2` | `#EDF2F8` | Recessed input & metric surfaces |
| `--ss-bg-elevated` | `#FFFFFF` | Elevated cards and dialogs |
| `--ss-brand-primary` | `#0B7A75` | Teal accent ink |
| `--ss-ink-primary` | `#0B1826` | High-contrast daylight ink |

---

## 2. Spatial Motion System (`frontend/src/components/MotionPrimitives.tsx` & `index.css`)

- **Page Transitions (`PageTransition`):** Fade + subtle vertical translate (`~200ms`) keyed by route tab.
- **Staggered Entrance (`StaggerRevealItem`):** Bounded sequential card entrance (`35ms` step) scoped to initial mount.
- **Interactive Cards (`InteractiveCard`):** Pointer-responsive radial highlight + damped micro-tilt clamped to ~`±2.5deg` via direct DOM style refs without React rerenders.
- **Animated Metrics (`AnimatedNumber`):** Smoothly interpolates real numeric changes (`~300ms`) and always settles on the authoritative backend value.
- **Animated SVGs:** Pure transform/opacity orbital rings on `HeroExchangeIllustration` plus breathing/blinking/waving transforms on `SwapBotAvatar`.
- **Accessibility & Visibility Throttling:** Automatically pauses CSS/rAF animations when `document.hidden === true` and honors both `@media (prefers-reduced-motion: reduce)` and user-selected `data-reduced-motion="true"`.

---

## 3. SwapBot Character & Architecture (`frontend/src/features/swapbot/`)

- **`SwapBotAvatar.tsx`:** Custom SVG robot using `requestAnimationFrame` cursor tracking (`±5.2px` pupil displacement, `±6.5deg` head tilt), zero per-move React state updates, automatic pointer-exit reset, coarse-pointer idle fallback, and expression states (`IDLE`, `CURIOUS`, `GREETING`, `GUIDING`, `THINKING`, `SUCCESS`, `CONCERNED`).
- **`swapbotKnowledge.ts`:** Deterministic local English & Hinglish intent matcher powered by live member, credit, booking, and validation-notice state.
- **`GuidedWalkthrough.tsx` & `walkthroughSteps.ts`:** 12-step spotlight + ring tutorial navigating cleanly across all modules with Previous/Next/Skip/Close, `Escape` dismissal, viewport-clamped positioning, and zero auto-mutations.
