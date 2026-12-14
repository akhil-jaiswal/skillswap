interface CategoryTheme {
  bg: string;
  darkBg: string;
  accent: string;
  stroke: string;
  pillText: string;
}

const CATEGORY_THEMES: Record<string, CategoryTheme> = {
  Programming: {
    bg: '#E6F5F3',
    darkBg: 'linear-gradient(135deg, rgba(16,44,62,0.92), rgba(11,54,60,0.88))',
    accent: '#4DE2E6',
    stroke: '#00C2A8',
    pillText: '#085F5B'
  },
  'Web & UI': {
    bg: '#EBF2FB',
    darkBg: 'linear-gradient(135deg, rgba(16,38,68,0.92), rgba(20,52,78,0.88))',
    accent: '#7C6CFF',
    stroke: '#4DE2E6',
    pillText: '#194569'
  },
  Design: {
    bg: '#FBF3E4',
    darkBg: 'linear-gradient(135deg, rgba(38,34,54,0.92), rgba(49,38,24,0.88))',
    accent: '#F2C66D',
    stroke: '#7C6CFF',
    pillText: '#7D4F09'
  },
  'Developer Tools': {
    bg: '#E6F3EE',
    darkBg: 'linear-gradient(135deg, rgba(13,40,46,0.92), rgba(16,56,48,0.88))',
    accent: '#4CE07B',
    stroke: '#00C2A8',
    pillText: '#13573A'
  },
  Communication: {
    bg: '#F8ECEE',
    darkBg: 'linear-gradient(135deg, rgba(42,27,52,0.92), rgba(56,30,45,0.88))',
    accent: '#F2C66D',
    stroke: '#4DE2E6',
    pillText: '#7A2E3A'
  },
  'Data & Analytics': {
    bg: '#E8F0FA',
    darkBg: 'linear-gradient(135deg, rgba(14,34,62,0.92), rgba(16,52,72,0.88))',
    accent: '#4DE2E6',
    stroke: '#7C6CFF',
    pillText: '#174270'
  },
  'Creative Arts': {
    bg: '#F4ECFB',
    darkBg: 'linear-gradient(135deg, rgba(35,24,62,0.92), rgba(50,28,58,0.88))',
    accent: '#7C6CFF',
    stroke: '#4DE2E6',
    pillText: '#53297D'
  },
  Career: {
    bg: '#EAF5EE',
    darkBg: 'linear-gradient(135deg, rgba(14,42,38,0.92), rgba(20,58,44,0.88))',
    accent: '#4CE07B',
    stroke: '#4DE2E6',
    pillText: '#145537'
  }
};

export function getCategoryTheme(category: string): CategoryTheme {
  return (
    CATEGORY_THEMES[category] ?? {
      bg: '#E6F5F3',
      darkBg: 'linear-gradient(135deg, rgba(16,44,62,0.92), rgba(11,54,60,0.88))',
      accent: '#4DE2E6',
      stroke: '#00C2A8',
      pillText: '#085F5B'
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
      style={{ backgroundColor: theme.bg }}
      aria-hidden="true"
    >
      <div
        className="hidden dark:block absolute inset-0"
        style={{ background: theme.darkBg }}
      />

      <div className="relative z-10 flex flex-col gap-1">
        <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/95 dark:bg-[#071321]/80 border border-black/5 dark:border-[#4de2e6]/25">
          <span className="dark:hidden" style={{ color: theme.pillText }}>
            {category}
          </span>
          <span className="hidden dark:inline text-[var(--ss-accent-cyan)]">{category}</span>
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
            <rect x="10" y="10" width="68" height="48" rx="8" fill="#0B1B2D" stroke={theme.stroke} strokeWidth="1.75" />
            <path d="M26 28L19 34L26 40" stroke={theme.accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M46 28L53 34L46 40" stroke={theme.accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M39 24L33 44" stroke="#F2C66D" strokeWidth="2" strokeLinecap="round" />
            <circle cx={variant === 0 ? 67 : 63} cy={variant === 0 ? 21 : 46} r="5.5" fill={theme.accent} />
          </>
        )}
        {category === 'Web & UI' && (
          <>
            <rect x="8" y="10" width="54" height="42" rx="7" fill="#0B1B2D" stroke={theme.stroke} strokeWidth="1.75" />
            <rect x="15" y="18" width="22" height="12" rx="3" fill={theme.accent} />
            <line x1="15" y1="38" x2="52" y2="38" stroke="#A8C0D6" strokeWidth="1.75" strokeLinecap="round" />
            <rect x="46" y="28" width="32" height="28" rx="6" fill="#10253C" stroke={theme.stroke} strokeWidth="1.75" />
            <circle cx="62" cy="42" r="5" fill="#F2C66D" />
          </>
        )}
        {category === 'Design' && (
          <>
            <circle cx="34" cy="34" r="20" fill="#0B1B2D" stroke={theme.stroke} strokeWidth="1.75" />
            <rect x="42" y="16" width="32" height="32" rx={variant === 0 ? 6 : 16} fill={theme.accent} opacity="0.9" />
            <circle cx="58" cy="32" r="6" fill="#0B1B2D" stroke="#F5FAFF" strokeWidth="1.5" />
            <path d="M22 46L44 22" stroke="#4DE2E6" strokeWidth="2" strokeLinecap="round" />
          </>
        )}
        {category === 'Developer Tools' && (
          <>
            <circle cx="24" cy="20" r="7" fill={theme.accent} />
            <circle cx="24" cy="48" r="7" fill="#0B1B2D" stroke={theme.stroke} strokeWidth="1.75" />
            <circle cx="64" cy="34" r="8" fill="#0B1B2D" stroke={theme.stroke} strokeWidth="1.75" />
            <path d="M24 27V41" stroke={theme.stroke} strokeWidth="2" />
            <path d="M31 20C45 20 45 34 56 34" stroke={theme.accent} strokeWidth="2" strokeLinecap="round" />
            <circle cx="64" cy="34" r="3" fill="#F2C66D" />
          </>
        )}
        {category === 'Communication' && (
          <>
            <rect x="12" y="14" width="44" height="30" rx="8" fill="#0B1B2D" stroke={theme.stroke} strokeWidth="1.75" />
            <path d="M22 44L18 54L30 44" fill="#0B1B2D" stroke={theme.stroke} strokeWidth="1.75" strokeLinejoin="round" />
            <path d="M64 20C69 24 72 29 72 34C72 39 69 44 64 48" stroke={theme.stroke} strokeWidth="2" strokeLinecap="round" />
            <path d="M72 14C78 20 81 27 81 34C81 41 78 48 72 54" stroke="#F2C66D" strokeWidth="2" strokeLinecap="round" />
            <line x1="22" y1="26" x2="45" y2="26" stroke="#F5FAFF" strokeWidth="1.75" strokeLinecap="round" />
            <line x1="22" y1="33" x2="38" y2="33" stroke="#A8C0D6" strokeWidth="1.75" strokeLinecap="round" />
          </>
        )}
        {category === 'Data & Analytics' && (
          <>
            <rect x="10" y="12" width="68" height="44" rx="8" fill="#0B1B2D" stroke={theme.stroke} strokeWidth="1.75" />
            <rect x="20" y="34" width="9" height="14" rx="2" fill={theme.accent} />
            <rect x="35" y={variant === 0 ? 26 : 22} width="9" height={variant === 0 ? 22 : 26} rx="2" fill="#F2C66D" />
            <rect x="50" y="19" width="9" height="29" rx="2" fill="#00C2A8" />
            <path d="M20 26L39 18L59 14" stroke="#F5FAFF" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="2 3" />
          </>
        )}
        {category === 'Creative Arts' && (
          <>
            <circle cx="44" cy="34" r="22" fill="#0B1B2D" stroke={theme.stroke} strokeWidth="1.75" />
            <circle cx="44" cy="34" r="11" fill={theme.accent} />
            <circle cx="44" cy="34" r="4" fill="#F2C66D" />
            <path d={variant === 0 ? 'M62 14L74 22' : 'M14 20L24 14'} stroke="#F5FAFF" strokeWidth="2" strokeLinecap="round" />
          </>
        )}
        {category === 'Career' && (
          <>
            <path d="M14 48L36 28L50 36L72 16" stroke={theme.stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M62 16H72V26" stroke={theme.stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="36" cy="28" r="5" fill={theme.accent} />
            <circle cx="50" cy="36" r="5" fill="#0B1B2D" stroke="#F5FAFF" strokeWidth="1.5" />
            <circle cx="72" cy="16" r="5" fill="#F2C66D" />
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
      className="w-full max-w-[248px] h-auto"
      aria-label="Two-way peer knowledge and time-credit exchange illustration"
    >
      <rect x="8" y="10" width="132" height="78" rx="14" fill="#0B1B2D" stroke="#4DE2E6" strokeOpacity="0.65" strokeWidth="1.75" />
      <circle cx="36" cy="36" r="13" fill="#4DE2E6" />
      <text x="36" y="40" textAnchor="middle" fill="#071321" fontSize="11" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
        M
      </text>
      <rect x="58" y="27" width="62" height="8" rx="4" fill="#F5FAFF" />
      <rect x="58" y="41" width="44" height="6" rx="3" fill="#A8C0D6" opacity="0.65" />
      <rect x="24" y="61" width="96" height="16" rx="8" fill="#10253C" stroke="#4DE2E6" strokeOpacity="0.35" />
      <text x="72" y="72" textAnchor="middle" fill="#4DE2E6" fontSize="9.5" fontWeight="700" fontFamily="Inter, sans-serif">
        TEACHES REACT
      </text>

      <rect x="180" y="96" width="132" height="78" rx="14" fill="#10253C" stroke="#00C2A8" strokeOpacity="0.7" strokeWidth="1.75" />
      <circle cx="208" cy="122" r="13" fill="#F2C66D" />
      <text x="208" y="126" textAnchor="middle" fill="#071321" fontSize="11" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
        A
      </text>
      <rect x="230" y="113" width="62" height="8" rx="4" fill="#F5FAFF" />
      <rect x="230" y="127" width="44" height="6" rx="3" fill="#4CE07B" opacity="0.85" />
      <rect x="196" y="147" width="96" height="16" rx="8" fill="#071321" stroke="#00C2A8" strokeOpacity="0.4" />
      <text x="244" y="158" textAnchor="middle" fill="#4CE07B" fontSize="9.5" fontWeight="700" fontFamily="Inter, sans-serif">
        TEACHES SQL
      </text>

      <path d="M150 42C198 42 228 58 238 86" stroke="#4DE2E6" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 4" />
      <path d="M232 80L239 88L244 78" stroke="#4DE2E6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

      <path d="M170 144C122 144 92 128 82 100" stroke="#F2C66D" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M88 106L81 98L76 108" stroke="#F2C66D" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

      <circle cx="160" cy="92" r="21" fill="#071321" stroke="#F2C66D" strokeWidth="2" />
      <circle cx="160" cy="92" r="14" fill="#10253C" stroke="#4DE2E6" strokeOpacity="0.5" strokeWidth="1.25" />
      <text x="160" y="96" textAnchor="middle" fill="#F2C66D" fontSize="10.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
        1 cr
      </text>
    </svg>
  );
}
