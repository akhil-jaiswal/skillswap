interface CategoryTheme {
  bg: string;
  darkBg: string;
  accent: string;
  stroke: string;
  pillText: string;
}

const CATEGORY_THEMES: Record<string, CategoryTheme> = {
  Programming: {
    bg: '#E8F2EC',
    darkBg: '#162C22',
    accent: '#C8E6A4',
    stroke: '#163E32',
    pillText: '#163E32'
  },
  'Web & UI': {
    bg: '#EDF3F8',
    darkBg: '#162736',
    accent: '#BFE0F5',
    stroke: '#194569',
    pillText: '#194569'
  },
  Design: {
    bg: '#F8F1E4',
    darkBg: '#2C2314',
    accent: '#EAD09F',
    stroke: '#6E4711',
    pillText: '#6E4711'
  },
  'Developer Tools': {
    bg: '#ECEFE7',
    darkBg: '#192A22',
    accent: '#C8E6A4',
    stroke: '#244A3C',
    pillText: '#244A3C'
  },
  Communication: {
    bg: '#F7EFEA',
    darkBg: '#2E1F19',
    accent: '#ECC6B3',
    stroke: '#7A3B23',
    pillText: '#7A3B23'
  },
  'Data & Analytics': {
    bg: '#EAEFF4',
    darkBg: '#162536',
    accent: '#C6DAF0',
    stroke: '#1D436B',
    pillText: '#1D436B'
  },
  'Creative Arts': {
    bg: '#F5EDF1',
    darkBg: '#2C1B26',
    accent: '#E7C5D6',
    stroke: '#6F2A4D',
    pillText: '#6F2A4D'
  },
  Career: {
    bg: '#EFF2E7',
    darkBg: '#212B19',
    accent: '#D5E4AE',
    stroke: '#3B4D1B',
    pillText: '#3B4D1B'
  }
};

export function getCategoryTheme(category: string): CategoryTheme {
  return (
    CATEGORY_THEMES[category] ?? {
      bg: '#E5EFE7',
      darkBg: '#162C22',
      accent: '#C8E6A4',
      stroke: '#163E32',
      pillText: '#163E32'
    }
  );
}

export function CategoryArtwork({
  category,
  title
}: {
  category: string;
  title?: string;
}) {
  const theme = getCategoryTheme(category);
  const variant = title ? title.length % 2 : 0;

  return (
    <div
      className="relative h-20 rounded-xl border border-[var(--ss-border-subtle)] overflow-hidden flex items-center justify-between px-4 transition-colors"
      style={{
        backgroundColor: theme.bg
      }}
      aria-hidden="true"
    >
      {/* Dark mode tint overlay */}
      <div
        className="hidden dark:block absolute inset-0"
        style={{ backgroundColor: theme.darkBg }}
      />

      <div className="relative z-10 flex flex-col gap-1">
        <span
          className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/95 dark:bg-[#13201B]/95 border border-black/5 dark:border-white/10"
          style={{ color: undefined }}
        >
          <span className="dark:hidden" style={{ color: theme.pillText }}>
            {category}
          </span>
          <span className="hidden dark:inline text-[var(--ss-accent-lime)]">{category}</span>
        </span>
      </div>

      <svg
        width="84"
        height="64"
        viewBox="0 0 88 68"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 shrink-0"
      >
        {category === 'Programming' && (
          <>
            <rect x="10" y="10" width="68" height="48" rx="8" fill="#FFFFFF" stroke={theme.stroke} strokeWidth="1.75" />
            <path d="M26 28L19 34L26 40" stroke={theme.stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M46 28L53 34L46 40" stroke={theme.stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M39 24L33 44" stroke="#D6A453" strokeWidth="2" strokeLinecap="round" />
            <circle cx={variant === 0 ? 67 : 63} cy={variant === 0 ? 21 : 46} r="6" fill={theme.accent} stroke={theme.stroke} strokeWidth="1.5" />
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
            <rect x="42" y="16" width="32" height="32" rx={variant === 0 ? 6 : 16} fill={theme.accent} stroke={theme.stroke} strokeWidth="1.75" />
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
            <rect x="35" y={variant === 0 ? 26 : 22} width="9" height={variant === 0 ? 22 : 26} rx="2" fill="#D6A453" stroke={theme.stroke} strokeWidth="1.25" />
            <rect x="50" y="19" width="9" height="29" rx="2" fill={theme.stroke} />
            <path d="M20 26L39 18L59 14" stroke={theme.stroke} strokeWidth="1.5" strokeLinecap="round" strokeDasharray="2 3" />
          </>
        )}
        {category === 'Creative Arts' && (
          <>
            <circle cx="44" cy="34" r="22" fill="#FFFFFF" stroke={theme.stroke} strokeWidth="1.75" />
            <circle cx="44" cy="34" r="11" fill={theme.accent} stroke={theme.stroke} strokeWidth="1.75" />
            <circle cx="44" cy="34" r="4" fill="#D6A453" />
            <path d={variant === 0 ? 'M62 14L74 22' : 'M14 20L24 14'} stroke={theme.stroke} strokeWidth="2" strokeLinecap="round" />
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
      viewBox="0 0 320 184"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full max-w-[240px] h-auto"
      aria-label="Two-way peer knowledge and time-credit exchange illustration"
    >
      <rect x="8" y="10" width="132" height="78" rx="14" fill="#FFFFFF" stroke="#163E32" strokeWidth="1.75" />
      <circle cx="36" cy="36" r="13" fill="#C8E6A4" stroke="#163E32" strokeWidth="1.5" />
      <text x="36" y="40" textAnchor="middle" fill="#163E32" fontSize="11" fontWeight="700" fontFamily="Manrope, sans-serif">
        M
      </text>
      <rect x="58" y="27" width="62" height="8" rx="4" fill="#163E32" />
      <rect x="58" y="41" width="44" height="6" rx="3" fill="#69776F" opacity="0.5" />
      <rect x="24" y="61" width="96" height="16" rx="8" fill="#E5EFE7" />
      <text x="72" y="72" textAnchor="middle" fill="#163E32" fontSize="9.5" fontWeight="700" fontFamily="Inter, sans-serif">
        TEACHES REACT
      </text>

      <rect x="180" y="96" width="132" height="78" rx="14" fill="#163E32" />
      <circle cx="208" cy="122" r="13" fill="#D6A453" />
      <text x="208" y="126" textAnchor="middle" fill="#15251F" fontSize="11" fontWeight="700" fontFamily="Manrope, sans-serif">
        A
      </text>
      <rect x="230" y="113" width="62" height="8" rx="4" fill="#FFFFFF" />
      <rect x="230" y="127" width="44" height="6" rx="3" fill="#C8E6A4" opacity="0.85" />
      <rect x="196" y="147" width="96" height="16" rx="8" fill="#235747" />
      <text x="244" y="158" textAnchor="middle" fill="#C8E6A4" fontSize="9.5" fontWeight="700" fontFamily="Inter, sans-serif">
        TEACHES SQL
      </text>

      <path d="M150 42C198 42 228 58 238 86" stroke="#D6A453" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 4" />
      <path d="M232 80L239 88L244 78" stroke="#D6A453" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

      <path d="M170 144C122 144 92 128 82 100" stroke="#D6A453" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M88 106L81 98L76 108" stroke="#D6A453" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

      <circle cx="160" cy="92" r="20" fill="#FDF4E3" stroke="#D6A453" strokeWidth="2" />
      <circle cx="160" cy="92" r="13.5" fill="#FFFFFF" stroke="#163E32" strokeWidth="1.25" />
      <text x="160" y="96" textAnchor="middle" fill="#163E32" fontSize="10.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
        1 cr
      </text>
    </svg>
  );
}
