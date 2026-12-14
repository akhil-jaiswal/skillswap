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
    darkBg: 'linear-gradient(135deg, rgba(16,29,48,0.95), rgba(14,43,54,0.9))',
    accent: '#55E5DF',
    stroke: '#2DD4BF',
    pillText: '#085F5B'
  },
  'Web & UI': {
    bg: '#EBF2FB',
    darkBg: 'linear-gradient(135deg, rgba(16,29,48,0.95), rgba(22,38,68,0.9))',
    accent: '#818CF8',
    stroke: '#55E5DF',
    pillText: '#194569'
  },
  Design: {
    bg: '#FBF3E4',
    darkBg: 'linear-gradient(135deg, rgba(24,29,48,0.95), rgba(44,34,26,0.9))',
    accent: '#F2C66D',
    stroke: '#818CF8',
    pillText: '#7D4F09'
  },
  'Developer Tools': {
    bg: '#E6F3EE',
    darkBg: 'linear-gradient(135deg, rgba(14,29,42,0.95), rgba(16,48,44,0.9))',
    accent: '#4CE07B',
    stroke: '#2DD4BF',
    pillText: '#13573A'
  },
  Communication: {
    bg: '#F8ECEE',
    darkBg: 'linear-gradient(135deg, rgba(28,24,48,0.95), rgba(48,28,45,0.9))',
    accent: '#F2C66D',
    stroke: '#55E5DF',
    pillText: '#7A2E3A'
  },
  'Data & Analytics': {
    bg: '#E8F0FA',
    darkBg: 'linear-gradient(135deg, rgba(14,28,54,0.95), rgba(16,44,64,0.9))',
    accent: '#55E5DF',
    stroke: '#818CF8',
    pillText: '#174270'
  },
  'Creative Arts': {
    bg: '#F4ECFB',
    darkBg: 'linear-gradient(135deg, rgba(26,22,52,0.95), rgba(42,26,56,0.9))',
    accent: '#818CF8',
    stroke: '#55E5DF',
    pillText: '#53297D'
  },
  Career: {
    bg: '#EAF5EE',
    darkBg: 'linear-gradient(135deg, rgba(14,32,38,0.95), rgba(18,48,42,0.9))',
    accent: '#4CE07B',
    stroke: '#55E5DF',
    pillText: '#145537'
  }
};

export function getCategoryTheme(category: string): CategoryTheme {
  return (
    CATEGORY_THEMES[category] ?? {
      bg: '#E6F5F3',
      darkBg: 'linear-gradient(135deg, rgba(16,29,48,0.95), rgba(14,43,54,0.9))',
      accent: '#55E5DF',
      stroke: '#2DD4BF',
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
      className="relative h-16 rounded-xl border border-[var(--ss-border-subtle)] overflow-hidden flex items-center justify-between px-3.5 transition-colors"
      style={{ backgroundColor: theme.bg }}
      aria-hidden="true"
    >
      <div
        className="hidden dark:block absolute inset-0"
        style={{ background: theme.darkBg }}
      />

      <div className="relative z-10 flex flex-col gap-1">
        <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/95 dark:bg-[#080F1D]/80 border border-black/5 dark:border-[#55E5DF]/20">
          <span className="dark:hidden" style={{ color: theme.pillText }}>
            {category}
          </span>
          <span className="hidden dark:inline text-[var(--ss-accent-cyan)]">{category}</span>
        </span>
      </div>

      <svg
        width="72"
        height="54"
        viewBox="0 0 88 68"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 shrink-0"
      >
        {category === 'Programming' && (
          <>
            <rect x="10" y="10" width="68" height="48" rx="8" fill="#080F1D" stroke={theme.stroke} strokeWidth="1.75" />
            <path d="M26 28L19 34L26 40" stroke={theme.accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M46 28L53 34L46 40" stroke={theme.accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M39 24L33 44" stroke="#F2C66D" strokeWidth="2" strokeLinecap="round" />
            <circle cx={variant === 0 ? 67 : 63} cy={variant === 0 ? 21 : 46} r="5.5" fill={theme.accent} />
          </>
        )}
        {category === 'Web & UI' && (
          <>
            <rect x="8" y="10" width="54" height="42" rx="7" fill="#080F1D" stroke={theme.stroke} strokeWidth="1.75" />
            <rect x="15" y="18" width="22" height="12" rx="3" fill={theme.accent} />
            <line x1="15" y1="38" x2="52" y2="38" stroke="#A8C0D6" strokeWidth="1.75" strokeLinecap="round" />
            <rect x="46" y="28" width="32" height="28" rx="6" fill="#101D30" stroke={theme.stroke} strokeWidth="1.75" />
            <circle cx="62" cy="42" r="5" fill="#F2C66D" />
          </>
        )}
        {category === 'Design' && (
          <>
            <circle cx="34" cy="34" r="20" fill="#080F1D" stroke={theme.stroke} strokeWidth="1.75" />
            <rect x="42" y="16" width="32" height="32" rx={variant === 0 ? 6 : 16} fill={theme.accent} opacity="0.9" />
            <circle cx="58" cy="32" r="6" fill="#080F1D" stroke="#F4F8FF" strokeWidth="1.5" />
            <path d="M22 46L44 22" stroke="#55E5DF" strokeWidth="2" strokeLinecap="round" />
          </>
        )}
        {category === 'Developer Tools' && (
          <>
            <circle cx="24" cy="20" r="7" fill={theme.accent} />
            <circle cx="24" cy="48" r="7" fill="#080F1D" stroke={theme.stroke} strokeWidth="1.75" />
            <circle cx="64" cy="34" r="8" fill="#080F1D" stroke={theme.stroke} strokeWidth="1.75" />
            <path d="M24 27V41" stroke={theme.stroke} strokeWidth="2" />
            <path d="M31 20C45 20 45 34 56 34" stroke={theme.accent} strokeWidth="2" strokeLinecap="round" />
            <circle cx="64" cy="34" r="3" fill="#F2C66D" />
          </>
        )}
        {category === 'Communication' && (
          <>
            <rect x="12" y="14" width="44" height="30" rx="8" fill="#080F1D" stroke={theme.stroke} strokeWidth="1.75" />
            <path d="M22 44L18 54L30 44" fill="#080F1D" stroke={theme.stroke} strokeWidth="1.75" strokeLinejoin="round" />
            <path d="M64 20C69 24 72 29 72 34C72 39 69 44 64 48" stroke={theme.stroke} strokeWidth="2" strokeLinecap="round" />
            <path d="M72 14C78 20 81 27 81 34C81 41 78 48 72 54" stroke="#F2C66D" strokeWidth="2" strokeLinecap="round" />
            <line x1="22" y1="26" x2="45" y2="26" stroke="#F4F8FF" strokeWidth="1.75" strokeLinecap="round" />
            <line x1="22" y1="33" x2="38" y2="33" stroke="#A8C0D6" strokeWidth="1.75" strokeLinecap="round" />
          </>
        )}
        {category === 'Data & Analytics' && (
          <>
            <rect x="10" y="12" width="68" height="44" rx="8" fill="#080F1D" stroke={theme.stroke} strokeWidth="1.75" />
            <rect x="20" y="34" width="9" height="14" rx="2" fill={theme.accent} />
            <rect x="35" y={variant === 0 ? 26 : 22} width="9" height={variant === 0 ? 22 : 26} rx="2" fill="#F2C66D" />
            <rect x="50" y="19" width="9" height="29" rx="2" fill="#2DD4BF" />
            <path d="M20 26L39 18L59 14" stroke="#F4F8FF" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="2 3" />
          </>
        )}
        {category === 'Creative Arts' && (
          <>
            <circle cx="44" cy="34" r="22" fill="#080F1D" stroke={theme.stroke} strokeWidth="1.75" />
            <circle cx="44" cy="34" r="11" fill={theme.accent} />
            <circle cx="44" cy="34" r="4" fill="#F2C66D" />
            <path d={variant === 0 ? 'M62 14L74 22' : 'M14 20L24 14'} stroke="#F4F8FF" strokeWidth="2" strokeLinecap="round" />
          </>
        )}
        {category === 'Career' && (
          <>
            <path d="M14 48L36 28L50 36L72 16" stroke={theme.stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M62 16H72V26" stroke={theme.stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="36" cy="28" r="5" fill={theme.accent} />
            <circle cx="50" cy="36" r="5" fill="#080F1D" stroke="#F4F8FF" strokeWidth="1.5" />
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
      viewBox="0 0 280 210"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full max-w-[248px] h-auto"
      aria-label="Animated peer learning, teaching, and circulating time-credit illustration"
    >
      {/* Outer Learning Orbit */}
      <g className="ss-anim-orbit" style={{ transformOrigin: '140px 105px' }}>
        <circle
          cx="140"
          cy="105"
          r="86"
          stroke="#55E5DF"
          strokeOpacity="0.28"
          strokeWidth="1.5"
          strokeDasharray="6 6"
        />
        {/* Circulating Credit Particles on Outer Orbit */}
        <circle cx="140" cy="19" r="5" fill="#55E5DF" />
        <circle cx="226" cy="105" r="4.5" fill="#F2C66D" />
      </g>

      {/* Inner Teaching Orbit */}
      <g className="ss-anim-orbit-reverse" style={{ transformOrigin: '140px 105px' }}>
        <circle
          cx="140"
          cy="105"
          r="56"
          stroke="#818CF8"
          strokeOpacity="0.35"
          strokeWidth="1.5"
          strokeDasharray="4 5"
        />
        <circle cx="140" cy="161" r="4.5" fill="#818CF8" />
        <circle cx="84" cy="105" r="4" fill="#4CE07B" />
      </g>

      {/* Learn Node Pill (Top Left) */}
      <g className="ss-anim-float">
        <rect
          x="10"
          y="22"
          width="100"
          height="42"
          rx="12"
          fill="#101D30"
          stroke="#55E5DF"
          strokeOpacity="0.55"
          strokeWidth="1.5"
        />
        <circle cx="28" cy="43" r="8" fill="#55E5DF" fillOpacity="0.2" stroke="#55E5DF" strokeWidth="1.2" />
        <text x="44" y="40" fill="#F4F8FF" fontSize="9.5" fontWeight="700" fontFamily="Inter, sans-serif">
          LEARN
        </text>
        <text x="44" y="52" fill="#55E5DF" fontSize="8.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
          -credit
        </text>
      </g>

      {/* Teach Node Pill (Bottom Right) */}
      <g className="ss-anim-float" style={{ animationDelay: '0.8s' }}>
        <rect
          x="170"
          y="146"
          width="100"
          height="42"
          rx="12"
          fill="#16243A"
          stroke="#818CF8"
          strokeOpacity="0.55"
          strokeWidth="1.5"
        />
        <circle cx="188" cy="167" r="8" fill="#818CF8" fillOpacity="0.22" stroke="#818CF8" strokeWidth="1.2" />
        <text x="204" y="164" fill="#F4F8FF" fontSize="9.5" fontWeight="700" fontFamily="Inter, sans-serif">
          TEACH
        </text>
        <text x="204" y="176" fill="#4CE07B" fontSize="8.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
          +credit
        </text>
      </g>

      {/* Central Time-Credit Exchange Emblem */}
      <circle cx="140" cy="105" r="28" fill="#080F1D" stroke="#F2C66D" strokeWidth="2" />
      <circle cx="140" cy="105" r="20" fill="#101D30" stroke="#55E5DF" strokeOpacity="0.45" strokeWidth="1.25" />
      <text
        x="140"
        y="102"
        textAnchor="middle"
        fill="#F2C66D"
        fontSize="11"
        fontWeight="800"
        fontFamily="JetBrains Mono, monospace"
      >
        1 HR
      </text>
      <text
        x="140"
        y="114"
        textAnchor="middle"
        fill="#A8C0D6"
        fontSize="7.5"
        fontWeight="700"
        fontFamily="Inter, sans-serif"
      >
        CREDIT
      </text>
    </svg>
  );
}
