import { useEffect, useRef } from 'react';
import { useMotionPreferences } from '../../components/MotionPrimitives.tsx';
import type { BotExpression } from './swapbotTypes.ts';

interface SwapBotAvatarProps {
  expression: BotExpression;
  size?: number;
  enableTracking?: boolean;
  onCuriousChange?: (curious: boolean) => void;
}

export function SwapBotAvatar({
  expression,
  size = 56,
  enableTracking = true,
  onCuriousChange
}: SwapBotAvatarProps) {
  const { reducedMotion } = useMotionPreferences();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const headRef = useRef<SVGGElement | null>(null);
  const leftPupilRef = useRef<SVGGElement | null>(null);
  const rightPupilRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    if (!enableTracking || reducedMotion) {
      if (headRef.current) headRef.current.style.transform = '';
      if (leftPupilRef.current) leftPupilRef.current.style.transform = '';
      if (rightPupilRef.current) rightPupilRef.current.style.transform = '';
      return;
    }

    const isCoarsePointer =
      typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
    if (isCoarsePointer) return;

    let targetPointerX = 0;
    let targetPointerY = 0;
    let pointerInside = false;
    let curPupilX = 0;
    let curPupilY = 0;
    let curTilt = 0;
    let rafId: number | null = null;
    let lastCuriousState = false;

    const updateCurious = (next: boolean) => {
      if (next !== lastCuriousState) {
        lastCuriousState = next;
        onCuriousChange?.(next);
      }
    };

    const tick = () => {
      rafId = null;
      if (document.hidden || !rootRef.current) return;

      let goalPx = 0;
      let goalPy = 0;
      let goalTilt = 0;

      if (pointerInside) {
        const rect = rootRef.current.getBoundingClientRect();
        // Eyes sit slightly above vertical center inside robot head
        const eyeCenterX = rect.left + rect.width / 2;
        const eyeCenterY = rect.top + rect.height * 0.43;
        const dx = targetPointerX - eyeCenterX;
        const dy = targetPointerY - eyeCenterY;
        const dist = Math.hypot(dx, dy);

        if (dist > 1) {
          const clampedDist = Math.min(dist, 260) / 260;
          const nx = dx / dist;
          const ny = dy / dist;
          goalPx = nx * clampedDist * 5.2;
          goalPy = ny * clampedDist * 4.5;
          goalTilt = nx * clampedDist * 6.5;
        }
        updateCurious(dist < 320);
      } else {
        updateCurious(false);
      }

      // Smooth interpolation toward goal
      const ease = 0.18;
      curPupilX += (goalPx - curPupilX) * ease;
      curPupilY += (goalPy - curPupilY) * ease;
      curTilt += (goalTilt - curTilt) * ease;

      const pupilTransform = `translate(${curPupilX.toFixed(2)}px, ${curPupilY.toFixed(2)}px)`;
      if (leftPupilRef.current) leftPupilRef.current.style.transform = pupilTransform;
      if (rightPupilRef.current) rightPupilRef.current.style.transform = pupilTransform;
      if (headRef.current) {
        headRef.current.style.transform = `rotate(${curTilt.toFixed(2)}deg)`;
      }

      const settled =
        !pointerInside &&
        Math.abs(curPupilX) < 0.05 &&
        Math.abs(curPupilY) < 0.05 &&
        Math.abs(curTilt) < 0.05;

      if (!settled) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const scheduleFrame = () => {
      if (rafId === null && !document.hidden) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      targetPointerX = e.clientX;
      targetPointerY = e.clientY;
      pointerInside = true;
      scheduleFrame();
    };

    const onPointerLeave = () => {
      pointerInside = false;
      updateCurious(false);
      scheduleFrame();
    };

    const onVisibilityChange = () => {
      if (document.hidden && rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('blur', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('blur', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [enableTracking, onCuriousChange, reducedMotion]);

  const accentHex =
    expression === 'SUCCESS'
      ? '#4CE07B'
      : expression === 'CONCERNED'
        ? '#F2C66D'
        : expression === 'GUIDING'
          ? '#818CF8'
          : '#55E5DF';

  return (
    <div
      ref={rootRef}
      style={{ width: size, height: Math.round(size * 1.08) }}
      className="relative flex flex-col items-center justify-center select-none shrink-0"
      aria-hidden="true"
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 80 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="ss-anim-float overflow-visible"
      >
        <defs>
          <linearGradient id="swapbotShell" x1="16" y1="16" x2="64" y2="70" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#263B59" />
            <stop offset="55%" stopColor="#16263D" />
            <stop offset="100%" stopColor="#0D192B" />
          </linearGradient>
          <linearGradient id="swapbotVisor" x1="20" y1="24" x2="60" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#070E1A" />
            <stop offset="100%" stopColor="#0C1B2E" />
          </linearGradient>
        </defs>

        {/* Robot Head (rotates gently via ref) */}
        <g ref={headRef} style={{ transformOrigin: '40px 44px' }}>
          {/* Antenna */}
          <line x1="40" y1="10" x2="40" y2="19" stroke="#5D7B9D" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="40" cy="8.5" r="3.6" fill={accentHex} />
          <circle cx="40" cy="8.5" r="6.5" fill={accentHex} opacity="0.22" />

          {/* Optional wave arm on Greeting */}
          {expression === 'GREETING' && (
            <path
              d="M65 44C71 39 73 33 70 28"
              stroke={accentHex}
              strokeWidth="3.2"
              strokeLinecap="round"
              className="ss-anim-wave"
            />
          )}

          {/* Ear Pods */}
          <rect x="11" y="34" width="6" height="14" rx="3" fill="#2A4060" stroke={accentHex} strokeOpacity="0.45" strokeWidth="1.2" />
          <rect x="63" y="34" width="6" height="14" rx="3" fill="#2A4060" stroke={accentHex} strokeOpacity="0.45" strokeWidth="1.2" />

          {/* Rounded Metallic Head Shell */}
          <rect
            x="16"
            y="18"
            width="48"
            height="42"
            rx="16"
            fill="url(#swapbotShell)"
            stroke={accentHex}
            strokeOpacity="0.55"
            strokeWidth="1.75"
          />

          {/* Metallic top sheen */}
          <path d="M27 21.5H53" stroke="#FFFFFF" strokeOpacity="0.24" strokeWidth="2" strokeLinecap="round" />

          {/* Dark Glass Face Visor */}
          <rect
            x="21"
            y="24.5"
            width="38"
            height="28"
            rx="10"
            fill="url(#swapbotVisor)"
            stroke="#55E5DF"
            strokeOpacity="0.2"
            strokeWidth="1"
          />

          {/* Eyes */}
          <g className={expression === 'SUCCESS' ? '' : 'ss-anim-blink'} style={{ transformOrigin: '40px 36px' }}>
            {expression === 'SUCCESS' ? (
              <>
                <path
                  d="M27 37.5C28.8 34 33 34 34.8 37.5"
                  stroke="#4CE07B"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
                <path
                  d="M45.2 37.5C47 34 51.2 34 53 37.5"
                  stroke="#4CE07B"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              </>
            ) : expression === 'CONCERNED' ? (
              <>
                <ellipse cx="31" cy="36.5" rx="4.2" ry="3.8" fill="#F2C66D" fillOpacity="0.24" stroke="#F2C66D" strokeWidth="1.3" />
                <ellipse cx="49" cy="36.5" rx="4.2" ry="3.8" fill="#F2C66D" fillOpacity="0.24" stroke="#F2C66D" strokeWidth="1.3" />
                <line x1="26.5" y1="31.5" x2="35" y2="33.5" stroke="#F2C66D" strokeWidth="1.5" strokeLinecap="round" />
                <line x1="53.5" y1="31.5" x2="45" y2="33.5" stroke="#F2C66D" strokeWidth="1.5" strokeLinecap="round" />
                <g ref={leftPupilRef}>
                  <circle cx="31" cy="36.5" r="2.1" fill="#F2C66D" />
                </g>
                <g ref={rightPupilRef}>
                  <circle cx="49" cy="36.5" r="2.1" fill="#F2C66D" />
                </g>
              </>
            ) : (
              <>
                {/* Left & Right Glowing Socket + Cursor-Tracked Pupils */}
                <circle cx="31" cy="36" r="5" fill={accentHex} fillOpacity="0.18" stroke={accentHex} strokeOpacity="0.5" strokeWidth="1" />
                <circle cx="49" cy="36" r="5" fill={accentHex} fillOpacity="0.18" stroke={accentHex} strokeOpacity="0.5" strokeWidth="1" />
                <g ref={leftPupilRef}>
                  <circle cx="31" cy="36" r="2.6" fill={accentHex} />
                  <circle cx="31.9" cy="35.1" r="0.85" fill="#F4F8FF" />
                </g>
                <g ref={rightPupilRef}>
                  <circle cx="49" cy="36" r="2.6" fill={accentHex} />
                  <circle cx="49.9" cy="35.1" r="0.85" fill="#F4F8FF" />
                </g>
              </>
            )}
          </g>

          {/* Expressive Mouth */}
          {expression === 'THINKING' ? (
            <g>
              <circle cx="35.5" cy="46.5" r="1.4" fill={accentHex} />
              <circle cx="40" cy="46.5" r="1.4" fill={accentHex} opacity="0.7" />
              <circle cx="44.5" cy="46.5" r="1.4" fill={accentHex} opacity="0.4" />
            </g>
          ) : expression === 'CONCERNED' ? (
            <path d="M35.5 47.5Q40 45 44.5 47.5" stroke="#F2C66D" strokeWidth="1.7" strokeLinecap="round" />
          ) : expression === 'SUCCESS' || expression === 'GREETING' ? (
            <path d="M34.5 45.5Q40 49.5 45.5 45.5" stroke={accentHex} strokeWidth="1.9" strokeLinecap="round" />
          ) : expression === 'GUIDING' ? (
            <rect x="35" y="45.2" width="10" height="2.4" rx="1.2" fill={accentHex} />
          ) : (
            <path d="M36 46Q40 48.2 44 46" stroke={accentHex} strokeOpacity="0.85" strokeWidth="1.7" strokeLinecap="round" />
          )}

          {/* Compact Collar Body Hover Pill */}
          <rect x="29" y="61" width="22" height="5.5" rx="2.75" fill="#1C304D" stroke={accentHex} strokeOpacity="0.4" strokeWidth="1" />
        </g>
      </svg>

      {/* Soft floating shadow */}
      <div
        className="w-9 h-1.5 rounded-full bg-black/45 blur-[2px] -mt-1 ss-anim-shadow"
      />
    </div>
  );
}
