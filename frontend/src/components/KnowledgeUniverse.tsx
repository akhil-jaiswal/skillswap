import { BookOpen, CalendarCheck2, Coins, Compass, GraduationCap } from 'lucide-react';
import { useRef, useState, type MouseEvent } from 'react';
import type { ModuleTab } from '../types/skillswap.ts';
import { useMotionPreferences } from './MotionPrimitives.tsx';

interface KnowledgeUniverseProps {
  onNavigateTab: (tab: ModuleTab) => void;
}

type NodeId = 'discover' | 'book' | 'teach' | 'earn';

interface UniverseNode {
  id: NodeId;
  label: string;
  roleLabel: string;
  hint: string;
  tab: ModuleTab;
  xClass: string;
  xPct: number;
  yPct: number;
  accentHex: string;
  icon: typeof Compass;
}

const NODES: UniverseNode[] = [
  {
    id: 'discover',
    label: 'Discover',
    roleLabel: 'LEARN',
    hint: 'Explore 18 peer skills',
    tab: 'marketplace',
    xClass: 'top-3 left-2 sm:left-4',
    xPct: 22,
    yPct: 20,
    accentHex: '#55E5DF',
    icon: Compass
  },
  {
    id: 'book',
    label: 'Book',
    roleLabel: 'LEARN · 1–5 CR',
    hint: 'Escrow credits to a slot',
    tab: 'marketplace',
    xClass: 'top-3 right-2 sm:right-4',
    xPct: 78,
    yPct: 20,
    accentHex: '#818CF8',
    icon: CalendarCheck2
  },
  {
    id: 'teach',
    label: 'Teach',
    roleLabel: 'MENTOR',
    hint: 'Host 30 or 60m sessions',
    tab: 'mentor',
    xClass: 'bottom-3 left-2 sm:left-4',
    xPct: 22,
    yPct: 80,
    accentHex: '#4CE07B',
    icon: GraduationCap
  },
  {
    id: 'earn',
    label: 'Earn',
    roleLabel: 'WALLET',
    hint: 'Receive held credits',
    tab: 'wallet',
    xClass: 'bottom-3 right-2 sm:right-4',
    xPct: 78,
    yPct: 80,
    accentHex: '#F2C66D',
    icon: Coins
  }
];

export function KnowledgeUniverse({ onNavigateTab }: KnowledgeUniverseProps) {
  const { reducedMotion, isCinematic } = useMotionPreferences();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [hoveredId, setHoveredId] = useState<NodeId | null>(null);
  const [sceneHovered, setSceneHovered] = useState(false);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !stageRef.current) return;
    if (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) {
      return;
    }

    const rect = stageRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    const maxAngle = isCinematic ? 8.5 : 4;
    const rotY = px * 2 * maxAngle;
    const rotX = -py * 2 * maxAngle;

    stageRef.current.style.transform = `perspective(1100px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
  };

  const handleMouseLeave = () => {
    setSceneHovered(false);
    setHoveredId(null);
    if (stageRef.current) {
      stageRef.current.style.transform = 'perspective(1100px) rotateX(0deg) rotateY(0deg)';
    }
  };

  const activeNode = NODES.find((n) => n.id === hoveredId) ?? null;

  return (
    <div
      data-testid="knowledge-universe"
      onMouseEnter={() => setSceneHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full max-w-[420px] h-[300px] sm:h-[330px] mx-auto flex items-center justify-center select-none"
      aria-label="Interactive Knowledge Universe: Discover, Book, Teach, Earn"
    >
      {/* 3D Perspective Rotating Stage */}
      <div
        ref={stageRef}
        className="relative w-full h-full transition-transform duration-200 ease-out will-change-transform"
        style={{ transform: 'perspective(1100px) rotateX(0deg) rotateY(0deg)' }}
      >
        {/* Layered SVG Orbits, Beams & Travelling Particles */}
        <svg
          viewBox="0 0 400 320"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <radialGradient id="kuCoreGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#55E5DF" stopOpacity="0.45" />
              <stop offset="55%" stopColor="#818CF8" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#080F1D" stopOpacity="0" />
            </radialGradient>

            <path id="kuPathLearn" d="M 88 64 Q 145 112 200 160 Q 255 112 312 64" />
            <path id="kuPathTeach" d="M 88 256 Q 145 208 200 160 Q 255 208 312 256" />
            <path id="kuPathCycle" d="M 312 64 C 350 130 350 190 312 256" />
            <path id="kuPathReturn" d="M 88 256 C 50 190 50 130 88 64" />
          </defs>

          {/* Central Ambient Halo */}
          <circle cx="200" cy="160" r="118" fill="url(#kuCoreGlow)" />

          {/* Orbital Ring 1 (Outer Cyan Tilted Plane) */}
          <g className="ss-anim-orbit" style={{ transformOrigin: '200px 160px' }}>
            <ellipse
              cx="200"
              cy="160"
              rx="142"
              ry="74"
              transform="rotate(-14 200 160)"
              stroke="#55E5DF"
              strokeOpacity={sceneHovered ? '0.48' : '0.26'}
              strokeWidth="1.4"
              strokeDasharray="6 6"
            />
            <circle cx="342" cy="160" r="4" fill="#55E5DF" />
            <circle cx="58" cy="160" r="3" fill="#F2C66D" />
          </g>

          {/* Orbital Ring 2 (Counter-rotating Violet Plane) */}
          <g className="ss-anim-orbit-reverse" style={{ transformOrigin: '200px 160px' }}>
            <ellipse
              cx="200"
              cy="160"
              rx="116"
              ry="62"
              transform="rotate(24 200 160)"
              stroke="#818CF8"
              strokeOpacity={sceneHovered ? '0.52' : '0.28'}
              strokeWidth="1.4"
              strokeDasharray="4 7"
            />
            <circle cx="200" cy="98" r="3.5" fill="#818CF8" />
          </g>

          {/* Orbital Ring 3 (Inner Emerald Core Ring) */}
          <g className="ss-anim-orbit-mid" style={{ transformOrigin: '200px 160px' }}>
            <circle
              cx="200"
              cy="160"
              r="72"
              stroke="#4CE07B"
              strokeOpacity="0.28"
              strokeWidth="1.2"
              strokeDasharray="3 5"
            />
            <circle cx="272" cy="160" r="3" fill="#4CE07B" />
          </g>

          {/* Connection Energy Beams from Core to All 4 Workflow Nodes */}
          {NODES.map((node) => {
            const x2 = (node.xPct / 100) * 400;
            const y2 = (node.yPct / 100) * 320;
            const isLit = hoveredId === node.id || sceneHovered;
            return (
              <line
                key={node.id}
                x1="200"
                y1="160"
                x2={x2}
                y2={y2}
                stroke={node.accentHex}
                strokeWidth={hoveredId === node.id ? '2.2' : '1.3'}
                strokeOpacity={hoveredId === node.id ? '0.92' : isLit ? '0.5' : '0.24'}
                strokeDasharray="6 6"
                className={!reducedMotion ? 'ss-anim-energy-flow transition-all duration-200' : ''}
              />
            );
          })}

          {/* Outer Circulation Curves */}
          <use
            href="#kuPathCycle"
            stroke="#818CF8"
            strokeOpacity={sceneHovered ? '0.55' : '0.25'}
            strokeWidth="1.25"
            strokeDasharray="5 5"
          />
          <use
            href="#kuPathReturn"
            stroke="#55E5DF"
            strokeOpacity={sceneHovered ? '0.55' : '0.25'}
            strokeWidth="1.25"
            strokeDasharray="5 5"
          />

          {/* Travelling Credit Particles Along Workflow Paths */}
          {!reducedMotion && (
            <>
              <circle r="4" fill="#55E5DF">
                <animateMotion dur="3.4s" repeatCount="indefinite">
                  <mpath href="#kuPathLearn" />
                </animateMotion>
              </circle>
              <circle r="3.8" fill="#F2C66D">
                <animateMotion dur="4.2s" repeatCount="indefinite">
                  <mpath href="#kuPathCycle" />
                </animateMotion>
              </circle>
              <circle r="4" fill="#4CE07B">
                <animateMotion dur="3.8s" repeatCount="indefinite">
                  <mpath href="#kuPathTeach" />
                </animateMotion>
              </circle>
              <circle r="3.5" fill="#F2C66D">
                <animateMotion dur="4.4s" repeatCount="indefinite">
                  <mpath href="#kuPathReturn" />
                </animateMotion>
              </circle>
            </>
          )}
        </svg>

        {/* Central Glowing Knowledge Core */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center">
          <div className="ss-anim-core-pulse absolute w-28 h-28 rounded-full border border-[#55E5DF]/40 bg-[#55E5DF]/5" />
          <div className="relative w-20 h-20 rounded-full bg-[#080F1D]/95 border-2 border-[#55E5DF]/70 shadow-[0_0_28px_rgba(85,229,223,0.35)] flex flex-col items-center justify-center text-center px-2">
            <BookOpen className="w-4 h-4 text-[#55E5DF] mb-0.5" />
            <span className="text-[11px] font-extrabold font-mono text-[#F2C66D] leading-tight">
              1–5 CR
            </span>
            <span className="text-[8px] font-bold tracking-wider uppercase text-[#A8C0D6]">
              Exchange
            </span>
          </div>
        </div>

        {/* 4 Interactive Floating LEARN & TEACH Satellite Nodes */}
        {NODES.map((node, idx) => {
          const Icon = node.icon;
          const isActive = hoveredId === node.id;
          return (
            <button
              key={node.id}
              type="button"
              data-testid={`ku-node-${node.id}`}
              onMouseEnter={() => setHoveredId(node.id)}
              onMouseLeave={() => setHoveredId(null)}
              onFocus={() => setHoveredId(node.id)}
              onBlur={() => setHoveredId(null)}
              onClick={() => onNavigateTab(node.tab)}
              style={{
                borderColor: isActive ? node.accentHex : undefined
              }}
              className={`absolute ${node.xClass} z-10 rounded-xl ss-glass-elevated border px-3 py-2 flex items-center gap-2 cursor-pointer transition-all duration-200 hover:scale-105 focus:scale-105`}
              title={`${node.label} — ${node.hint}`}
            >
              <span
                className="ss-anim-float w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                style={{
                  animationDelay: `${idx * 0.45}s`,
                  backgroundColor: `${node.accentHex}20`,
                  border: `1px solid ${node.accentHex}55`,
                  color: node.accentHex
                }}
              >
                <Icon className="w-3.5 h-3.5" />
              </span>
              <div className="text-left leading-tight">
                <div className="text-[9px] font-mono uppercase tracking-wider text-[var(--ss-ink-muted)]">
                  {node.roleLabel}
                </div>
                <div className="text-xs font-extrabold text-[var(--ss-ink-primary)]">
                  {node.label}
                </div>
              </div>
            </button>
          );
        })}

        {/* Hover Contextual Caption Bar */}
        <div
          className={`absolute left-1/2 -translate-x-1/2 bottom-1 pointer-events-none transition-all duration-200 ${
            activeNode ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1'
          }`}
        >
          {activeNode && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#080F1D]/90 border border-[var(--ss-border-strong)] px-3 py-1 text-[11px] font-semibold text-[#F4F8FF] whitespace-nowrap shadow-md">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: activeNode.accentHex }}
              />
              {activeNode.label}: {activeNode.hint}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
