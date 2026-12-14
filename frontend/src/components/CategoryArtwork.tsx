interface CategoryTheme {
  bg: string;
  accent: string;
  stroke: string;
  pillBg: string;
  pillText: string;
}

const CATEGORY_THEMES: Record<string, CategoryTheme> = {
  Programming: {
    bg: '#E8F2EC',
    accent: '#C8E6A4',
    stroke: '#163E32',
    pillBg: '#E5EFE7',
    pillText: '#163E32'
  },
  'Web & UI': {
    bg: '#EDF3F8',
    accent: '#BFE0F5',
    stroke: '#194569',
    pillBg: '#E7F0F8',
    pillText: '#194569'
  },
  Design: {
    bg: '#F8F1E4',
    accent: '#EAD09F',
    stroke: '#6E4711',
    pillBg: '#F9EEDB',
    pillText: '#6E4711'
  },
  'Developer Tools': {
    bg: '#ECEFE7',
    accent: '#C8E6A4',
    stroke: '#244A3C',
    pillBg: '#E5ECE2',
    pillText: '#244A3C'
  },
  Communication: {
    bg: '#F7EFEA',
    accent: '#ECC6B3',
    stroke: '#7A3B23',
    pillBg: '#F6E8E1',
    pillText: '#7A3B23'
  },
  'Data & Analytics': {
    bg: '#EAEFF4',
    accent: '#C6DAF0',
    stroke: '#1D436B',
    pillBg: '#E4ECF5',
    pillText: '#1D436B'
  },
  'Creative Arts': {
    bg: '#F5EDF1',
    accent: '#E7C5D6',
    stroke: '#6F2A4D',
    pillBg: '#F3E6ED',
    pillText: '#6F2A4D'
  },
  Career: {
    bg: '#EFF2E7',
    accent: '#D5E4AE',
    stroke: '#3B4D1B',
    pillBg: '#EAF0DC',
    pillText: '#3B4D1B'
  }
};

export function getCategoryTheme(category: string): CategoryTheme {
  return (
    CATEGORY_THEMES[category] ?? {
      bg: '#E5EFE7',
      accent: '#C8E6A4',
      stroke: '#163E32',
      pillBg: '#E5EFE7',
      pillText: '#163E32'
    }
  );
}

export function CategoryArtwork({ category }: { category: string }) {
  const theme = getCategoryTheme(category);

  return (
    <div
      className="relative h-24 rounded-xl border border-[var(--ss-border-subtle)] overflow-hidden flex items-center justify-between px-4"
      style={{ backgroundColor: theme.bg }}
      aria-hidden="true"
    >
      <div className="space-y-1">
        <span
          className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/90 border border-black/5"
          style={{ color: theme.pillText }}
        >
          {category}
        </span>
      </div>

      <svg
        width="88"
        height="68"
        viewBox="0 0 88 68"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        {category === 'Programming' && (
          <>
            <rect x="10" y="10" width="68" height="48" rx="8" fill="#FFFFFF" stroke={theme.stroke} strokeWidth="1.75" />
            <path d="M26 28L19 34L26 40" stroke={theme.stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M46 28L53 34L46 40" stroke={theme.stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M39 24L33 44" stroke="#D6A453" strokeWidth="2" strokeLinecap="round" />
            <circle cx="67" cy="21" r="6" fill={theme.accent} stroke={theme.stroke} strokeWidth="1.5" />
          </>
        )}
        {category === 'Web & UI' && (
          <>
            <rect x="8" y="10" width="54" height="42" rx="7" fill="#FFFFFF" stroke={theme.stroke} strokeWidth="1.75" />
            <rect x="15" y="18" width="22" height="12" rx="3" fill={theme.accent} stroke={theme.stroke} strokeWidth="1.25" />
            <line x1="15" y1="38" x2="52" y2="38" stroke={theme.stroke} strokeWidth="1.75" strokeLinecap="round" />
            <rect x="46" y="28" width="32" height="28" rx="6" fill="#FFFFFF" stroke={theme.stroke} strokeWidth="1.75" />
            <circle cx="62" cy="42" r="5" fill="#D6A453" />
          </>
        )}
        {category === 'Design' && (
          <>
            <circle cx="34" cy="34" r="20" fill="#FFFFFF" stroke={theme.stroke} strokeWidth="1.75" />
            <rect x="42" y="16" width="32" height="32" rx="6" fill={theme.accent} stroke={theme.stroke} strokeWidth="1.75" />
            <circle cx="58" cy="32" r="6" fill="#FFFFFF" stroke={theme.stroke} strokeWidth="1.5" />
            <path d="M22 46L44 22" stroke="#D6A453" strokeWidth="2" strokeLinecap="round" />
          </>
        )}
        {category === 'Developer Tools' && (
          <>
            <circle cx="24" cy="20" r="7" fill={theme.accent} stroke={theme.stroke} strokeWidth="1.75" />
            <circle cx="24" cy="48" r="7" fill="#FFFFFF" stroke={theme.stroke} strokeWidth="1.75" />
            <circle cx="64" cy="34" r="8" fill="#FFFFFF" stroke={theme.stroke} strokeWidth="1.75" />
            <path d="M24 27V41" stroke={theme.stroke} strokeWidth="2" />
            <path d="M31 20C45 20 45 34 56 34" stroke={theme.stroke} strokeWidth="2" strokeLinecap="round" />
            <circle cx="64" cy="34" r="3" fill="#D6A453" />
          </>
        )}
        {category === 'Communication' && (
          <>
            <rect x="12" y="14" width="44" height="30" rx="8" fill="#FFFFFF" stroke={theme.stroke} strokeWidth="1.75" />
            <path d="M22 44L18 54L30 44" fill="#FFFFFF" stroke={theme.stroke} strokeWidth="1.75" strokeLinejoin="round" />
            <path d="M64 20C69 24 72 29 72 34C72 39 69 44 64 48" stroke={theme.stroke} strokeWidth="2" strokeLinecap="round" />
            <path d="M72 14C78 20 81 27 81 34C81 41 78 48 72 54" stroke="#D6A453" strokeWidth="2" strokeLinecap="round" />
            <line x1="22" y1="26" x2="45" y2="26" stroke={theme.stroke} strokeWidth="1.75" strokeLinecap="round" />
            <line x1="22" y1="33" x2="38" y2="33" stroke={theme.stroke} strokeWidth="1.75" strokeLinecap="round" />
          </>
        )}
        {category === 'Data & Analytics' && (
          <>
            <rect x="10" y="12" width="68" height="44" rx="8" fill="#FFFFFF" stroke={theme.stroke} strokeWidth="1.75" />
            <rect x="20" y="34" width="9" height="14" rx="2" fill={theme.accent} stroke={theme.stroke} strokeWidth="1.25" />
            <rect x="35" y="26" width="9" height="22" rx="2" fill="#D6A453" stroke={theme.stroke} strokeWidth="1.25" />
            <rect x="50" y="19" width="9" height="29" rx="2" fill={theme.stroke} />
            <path d="M20 26L39 18L59 14" stroke={theme.stroke} strokeWidth="1.5" strokeLinecap="round" strokeDasharray="2 3" />
          </>
        )}
        {category === 'Creative Arts' && (
          <>
            <circle cx="44" cy="34" r="22" fill="#FFFFFF" stroke={theme.stroke} strokeWidth="1.75" />
            <circle cx="44" cy="34" r="11" fill={theme.accent} stroke={theme.stroke} strokeWidth="1.75" />
            <circle cx="44" cy="34" r="4" fill="#D6A453" />
            <path d="M62 14L74 22" stroke={theme.stroke} strokeWidth="2" strokeLinecap="round" />
          </>
        )}
        {category === 'Career' && (
          <>
            <path d="M14 48L36 28L50 36L72 16" stroke={theme.stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M62 16H72V26" stroke={theme.stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="36" cy="28" r="5" fill={theme.accent} stroke={theme.stroke} strokeWidth="1.5" />
            <circle cx="50" cy="36" r="5" fill="#FFFFFF" stroke={theme.stroke} strokeWidth="1.5" />
            <circle cx="72" cy="16" r="5" fill="#D6A453" stroke={theme.stroke} strokeWidth="1.5" />
          </>
        )}
      </svg>
    </div>
  );
}

export function HeroExchangeIllustration() {
  return (
    <svg
      viewBox="0 0 320 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full max-w-[300px] h-auto"
      aria-label="Two-way peer knowledge and time-credit exchange illustration"
    >
      <rect x="8" y="14" width="132" height="84" rx="14" fill="#FFFFFF" stroke="#163E32" strokeWidth="1.75" />
      <circle cx="36" cy="42" r="14" fill="#C8E6A4" stroke="#163E32" strokeWidth="1.5" />
      <text x="36" y="46" textAnchor="middle" fill="#163E32" fontSize="11" fontWeight="700" fontFamily="Manrope, sans-serif">
        M
      </text>
      <rect x="60" y="32" width="62" height="8" rx="4" fill="#163E32" />
      <rect x="60" y="46" width="44" height="6" rx="3" fill="#69776F" opacity="0.5" />
      <rect x="24" y="68" width="96" height="16" rx="8" fill="#E5EFE7" />
      <text x="72" y="79" textAnchor="middle" fill="#163E32" fontSize="9.5" fontWeight="700" fontFamily="Inter, sans-serif">
        TEACHES REACT
      </text>

      <rect x="180" y="102" width="132" height="84" rx="14" fill="#163E32" />
      <circle cx="208" cy="130" r="14" fill="#D6A453" />
      <text x="208" y="134" textAnchor="middle" fill="#15251F" fontSize="11" fontWeight="700" fontFamily="Manrope, sans-serif">
        A
      </text>
      <rect x="232" y="120" width="62" height="8" rx="4" fill="#FFFFFF" />
      <rect x="232" y="134" width="44" height="6" rx="3" fill="#C8E6A4" opacity="0.85" />
      <rect x="196" y="156" width="96" height="16" rx="8" fill="#235747" />
      <text x="244" y="167" textAnchor="middle" fill="#C8E6A4" fontSize="9.5" fontWeight="700" fontFamily="Inter, sans-serif">
        TEACHES SQL
      </text>

      {/* Two-way exchange arcs */}
      <path d="M150 48C198 48 228 64 238 92" stroke="#163E32" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 4" />
      <path d="M232 86L239 94L244 84" stroke="#163E32" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

      <path d="M170 152C122 152 92 136 82 108" stroke="#D6A453" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M88 114L81 106L76 116" stroke="#D6A453" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

      {/* Center time-credit emblem */}
      <circle cx="160" cy="100" r="21" fill="#FDF4E3" stroke="#D6A453" strokeWidth="2" />
      <circle cx="160" cy="100" r="14" fill="#FFFFFF" stroke="#163E32" strokeWidth="1.25" />
      <text x="160" y="104" textAnchor="middle" fill="#163E32" fontSize="11" fontWeight="800" fontFamily="JetBrains Mono, monospace">
        1 cr
      </text>
    </svg>
  );
}
