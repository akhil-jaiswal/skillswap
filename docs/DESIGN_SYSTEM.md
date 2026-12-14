# SkillSwap — Design System Specification (Dark Luxury Edition)

**Creative Direction:** Dark Luxury Midnight Glass × Fintech Precision × Academia-OS-Inspired Knowledge Dashboard  
**Default Theme:** `dark` (`data-theme="dark"`), with full persisted `Light / Dark / System` theme switching (`skillswap_theme_preference`).  
**Roll No:** `2601010023`

---

## 1. Color Tokens (`frontend/src/styles/tokens.css`)

### Dark Luxury Primary Palette (`:root[data-theme='dark']`)
| Token | Value | Usage |
| --- | --- | --- |
| `--ss-bg-canvas` | `#071321` | Deep midnight canvas with subtle radial ambient gradients |
| `--ss-bg-surface` | `rgba(11, 27, 45, 0.84)` | Primary frosted glass surfaces (`.ss-glass`) |
| `--ss-bg-surface-2` | `rgba(8, 20, 36, 0.78)` | Nested inset containers, form fields, modal summary panels |
| `--ss-bg-elevated` | `rgba(16, 37, 60, 0.92)` | Elevated glass cards, sidebar cards, modals, sheets (`.ss-glass-elevated`) |
| `--ss-bg-muted` | `rgba(19, 44, 71, 0.9)` | Neutral filter pills, subtle badges, hover fills |
| `--ss-bg-accent-soft` | `rgba(0, 194, 168, 0.14)` | Selected pills, active nav highlights, callout banners |
| `--ss-bg-amber-soft` | `rgba(242, 198, 109, 0.14)` | Credit badge surfaces and rating banners |
| `--ss-brand-primary` | `#00c2a8` | Primary teal accent |
| `--ss-accent-cyan` | `#4de2e6` | Cyan glow accent, active counters, KPI highlights |
| `--ss-accent-violet` | `#7c6cff` | Reserve/secondary differentiator accent |
| `--ss-accent-green` | `#4ce07b` | Positive completion and earning highlights |
| `--ss-credit-gold` | `#f2c66d` | Time-credit emblem, held credits, and star rating accents |
| `--ss-ink-primary` | `#f5faff` | High-contrast headings and primary text |
| `--ss-ink-secondary` | `#a8c0d6` | Body descriptions and table headers |
| `--ss-ink-muted` | `#6d8296` | Auxiliary timestamps and IDs |
| `--ss-border-subtle` | `rgba(86, 211, 255, 0.18)` | Crisp cyan-tinted glass borders |
| `--ss-border-strong` | `rgba(86, 211, 255, 0.36)` | Focused controls and highlighted cards |

### Light Mode Companion Palette (`:root`)
| Token | Value | Usage |
| --- | --- | --- |
| `--ss-bg-canvas` | `#f2f6fa` | Clean daylight canvas with soft ambient tint |
| `--ss-bg-surface` | `rgba(255, 255, 255, 0.92)` | Light frosted surfaces |
| `--ss-bg-surface-2` | `#eef4fa` | Nested form controls & recessed panels |
| `--ss-bg-elevated` | `#ffffff` | Modals, elevated cards, sheets |
| `--ss-brand-primary` | `#0b7a75` | Deep teal primary brand ink |
| `--ss-ink-primary` | `#0b1826` | Primary light-mode typography |

### Semantic Status Tokens
| State | Dark Ink | Dark Surface | Light Ink | Light Surface |
| --- | --- | --- | --- | --- |
| **Success / Completed** | `#4ce07b` | `rgba(76, 224, 123, 0.13)` | `#0e7a43` | `#e3f7ec` |
| **Error** | `#ff7b7b` | `rgba(255, 107, 107, 0.14)` | `#b42318` | `#feeceb` |
| **Warning** | `#f2c66d` | `rgba(242, 198, 109, 0.13)` | `#9a5b13` | `#fef6e4` |
| **Pending / Booked** | `#67e8f9` | `rgba(77, 226, 230, 0.13)` | `#0e5aa7` | `#e7f2fe` |
| **Cancelled** | `#a8c0d6` | `rgba(109, 130, 150, 0.16)` | `#52677a` | `#ebf0f5` |

---

## 2. Glassmorphism & CTA Utilities (`frontend/src/styles/index.css`)

- **`.ss-glass`:** `var(--ss-bg-surface)`, `1px solid var(--ss-border-subtle)`, `var(--ss-shadow-card)`, `backdrop-filter: blur(16px)`.
- **`.ss-glass-elevated`:** `var(--ss-bg-elevated)`, `1px solid var(--ss-border-subtle)`, `var(--ss-shadow-card)`, `backdrop-filter: blur(20px)`.
- **`.ss-cta-glow`:** Linear gradient `#00c2a8 -> #4de2e6` with dark ink `#051824` (ensuring high WCAG contrast on all primary CTAs and active pills in both dark and light themes) plus `--ss-glow-primary`.

---

## 3. Typography, Accessibility & Motion

- **Display / Headings (`--ss-font-display`):** `Plus Jakarta Sans`, `Inter`, system fallback.
- **Body (`--ss-font-sans`):** `Inter`, system fallback.
- **Monospace (`--ss-font-mono`):** `JetBrains Mono` for `Roll No: 2601010023`, booking IDs, and ledger references.
- **Numeric Discipline:** `.tabular-nums` applied to all balances, escrowed amounts, costs, and table columns.
- **Z-Index Layers:** Sticky top header (`30`), mobile bottom navigation (`35`), `SkillSwap Copilot` floating panel (`45`), modals/sheets (`50`), status banner (`60`).
- **Accessibility & Motion:** Double focus ring (`--ss-focus-ring`), Escape-to-close on all dialogs and the Copilot panel, `@media (prefers-reduced-motion: reduce)` support.

---

## 4. Custom Category SVG System (`CategoryArtwork.tsx`)

Inline theme-aware SVGs covering all 8 categories (`Programming`, `Web & UI`, `Design`, `Developer Tools`, `Communication`, `Data & Analytics`, `Creative Arts`, `Career`) plus the `HeroExchangeIllustration` diagram rendered on the Dashboard Hero without external image assets.
