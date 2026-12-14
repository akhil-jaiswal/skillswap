import { useEffect, useRef, useState } from 'react';
import { useMotionPreferences } from '../../components/MotionPrimitives.tsx';
import type { BotExpression } from './swapbotTypes.ts';

interface SwapBotAvatarProps {
  expression: BotExpression;
  size?: number;
  enableTracking?: boolean;
  pointing?: 'left' | 'right' | null;
  onCuriousChange?: (curious: boolean) => void;
}

export function SwapBotAvatar({
  expression,
  size = 78,
  enableTracking = true,
  pointing = null,
  onCuriousChange
}: SwapBotAvatarProps) {
  const { reducedMotion, isCinematic } = useMotionPreferences();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const bodyRef = useRef<SVGGElement | null>(null);
  const headRef = useRef<SVGGElement | null>(null);
  const leftSocketRef = useRef<SVGCircleElement | null>(null);
  const rightSocketRef = useRef<SVGCircleElement | null>(null);
  const leftPupilRef = useRef<SVGGElement | null>(null);
  const rightPupilRef = useRef<SVGGElement | null>(null);

  const [isBlinking, setIsBlinking] = useState(false);
  const [idleWave, setIdleWave] = useState(false);

  // Natural irregular blinking loop (paused when hidden or reducedMotion)
  useEffect(() => {
    if (reducedMotion || expression === 'SUCCESS') {
      setIsBlinking(false);
      return;
    }

    let timeoutId: number | null = null;
    let blinkCloseId: number | null = null;
    let cancelled = false;

    const scheduleBlink = () => {
      if (cancelled) return;
      const nextDelay = 2400 + Math.floor(Math.random() * 2800);
      timeoutId = window.setTimeout(() => {
        if (!document.hidden && !cancelled) {
          setIsBlinking(true);
          blinkCloseId = window.setTimeout(() => {
            if (!cancelled) setIsBlinking(false);
            scheduleBlink();
          }, 115);
        } else {
          scheduleBlink();
        }
      }, nextDelay);
    };

    scheduleBlink();
    return () => {
      cancelled = true;
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      if (blinkCloseId !== null) window.clearTimeout(blinkCloseId);
    };
  }, [expression, reducedMotion]);

  // Occasional friendly wave while idle in cinematic mode
  useEffect(() => {
    if (!isCinematic || reducedMotion) {
      setIdleWave(false);
      return;
    }
    const interval = window.setInterval(() => {
      if (!document.hidden && expression === 'IDLE') {
        setIdleWave(true);
        window.setTimeout(() => setIdleWave(false), 1400);
      }
    }, 18_000);
    return () => window.clearInterval(interval);
  }, [expression, isCinematic, reducedMotion]);

  // Full-screen independent dual-eye cursor tracking via rAF (zero pointermove React rerenders)
  useEffect(() => {
    if (!enableTracking || reducedMotion) {
      if (headRef.current) headRef.current.style.transform = '';
      if (bodyRef.current) bodyRef.current.style.transform = '';
      if (leftPupilRef.current) leftPupilRef.current.style.transform = '';
      if (rightPupilRef.current) rightPupilRef.current.style.transform = '';
      return;
    }

    const isCoarsePointer =
      typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
    if (isCoarsePointer) return;

    let pointerX = 0;
    let pointerY = 0;
    let pointerInside = false;

    let lpx = 0;
    let lpy = 0;
    let rpx = 0;
    let rpy = 0;
    let curHeadRot = 0;
    let curBodyRot = 0;
    let rafId: number | null = null;
    let lastCurious = false;

    const syncCurious = (next: boolean) => {
      if (next !== lastCurious) {
        lastCurious = next;
        onCuriousChange?.(next);
      }
    };

    const computeEyeVector = (socketEl: SVGCircleElement | null, maxShift: number) => {
      if (!socketEl) return { x: 0, y: 0, dist: 999 };
      const r = socketEl.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dx = pointerX - cx;
      const dy = pointerY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist < 1) return { x: 0, y: 0, dist: 0 };
      const ratio = Math.min(dist, 420) / 420;
      return {
        x: (dx / dist) * (maxShift * (0.35 + ratio * 0.65)),
        y: (dy / dist) * (maxShift * (0.35 + ratio * 0.65)),
        dist
      };
    };

    const tick = () => {
      rafId = null;
      if (document.hidden || !rootRef.current) return;

      let targetLx = 0;
      let targetLy = 0;
      let targetRx = 0;
      let targetRy = 0;
      let targetHeadRot = 0;
      let targetBodyRot = 0;

      if (pointerInside) {
        const leftVec = computeEyeVector(leftSocketRef.current, 5.4);
        const rightVec = computeEyeVector(rightSocketRef.current, 5.4);
        targetLx = leftVec.x;
        targetLy = leftVec.y;
        targetRx = rightVec.x;
        targetRy = rightVec.y;

        const rootRect = rootRef.current.getBoundingClientRect();
        const midX = rootRect.left + rootRect.width / 2;
        const relX = Math.max(-1, Math.min(1, (pointerX - midX) / 420));
        targetHeadRot = relX * 6.8;
        targetBodyRot = relX * 3.0;
        syncCurious(Math.min(leftVec.dist, rightVec.dist) < 360);
      } else {
        syncCurious(false);
      }

      const spring = 0.2;
      lpx += (targetLx - lpx) * spring;
      lpy += (targetLy - lpy) * spring;
      rpx += (targetRx - rpx) * spring;
      rpy += (targetRy - rpy) * spring;
      curHeadRot += (targetHeadRot - curHeadRot) * 0.16;
      curBodyRot += (targetBodyRot - curBodyRot) * 0.14;

      if (leftPupilRef.current) {
        leftPupilRef.current.style.transform = `translate(${lpx.toFixed(2)}px, ${lpy.toFixed(2)}px)`;
      }
      if (rightPupilRef.current) {
        rightPupilRef.current.style.transform = `translate(${rpx.toFixed(2)}px, ${rpy.toFixed(2)}px)`;
      }
      if (headRef.current) {
        headRef.current.style.transform = `rotate(${curHeadRot.toFixed(2)}deg)`;
      }
      if (bodyRef.current) {
        bodyRef.current.style.transform = `rotate(${curBodyRot.toFixed(2)}deg)`;
      }

      const settled =
        !pointerInside &&
        Math.abs(lpx) < 0.05 &&
        Math.abs(lpy) < 0.05 &&
        Math.abs(rpx) < 0.05 &&
        Math.abs(rpy) < 0.05 &&
        Math.abs(curHeadRot) < 0.05;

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
      pointerX = e.clientX;
      pointerY = e.clientY;
      pointerInside = true;
      scheduleFrame();
    };

    const onPointerLeave = () => {
      pointerInside = false;
      syncCurious(false);
      scheduleFrame();
    };

    const onVisibility = () => {
      if (document.hidden && rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('blur', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('blur', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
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

  const waveActive = expression === 'GREETING' || idleWave;

  return (
    <div
      ref={rootRef}
      style={{ width: size, height: Math.round(size * 1.1) }}
      className="relative flex flex-col items-center justify-center select-none shrink-0"
      aria-hidden="true"
    >
      <svg
        width={size}
        height={Math.round(size * 1.05)}
        viewBox="0 0 96 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="ss-anim-float overflow-visible"
      >
        <defs>
          <linearGradient id="sbHeadMetal" x1="20" y1="16" x2="76" y2="66" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#354F73" />
            <stop offset="48%" stopColor="#1D2F4C" />
            <stop offset="100%" stopColor="#0E1A2D" />
          </linearGradient>
          <linearGradient id="sbBodyMetal" x1="28" y1="64" x2="68" y2="92" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#283F61" />
            <stop offset="100%" stopColor="#101D32" />
          </linearGradient>
          <linearGradient id="sbVisor" x1="24" y1="26" x2="72" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#060D18" />
            <stop offset="100%" stopColor="#0D1E34" />
          </linearGradient>
        </defs>

        {/* Body & Floating Side Arms (rotates lightly toward pointer) */}
        <g ref={bodyRef} style={{ transformOrigin: '48px 74px' }}>
          {/* Left Floating Arm Pod */}
          <g
            style={{
              transformOrigin: '24px 72px',
              transform: pointing === 'left' ? 'translate(-4px, -4px) rotate(22deg)' : undefined
            }}
          >
            <rect
              x="14"
              y="66"
              width="10"
              height="19"
              rx="5"
              fill="#223656"
              stroke={accentHex}
              strokeOpacity="0.45"
              strokeWidth="1.25"
            />
          </g>

          {/* Right Floating Arm Pod (waves on GREETING / points on GUIDING) */}
          <g
            className={waveActive ? 'ss-anim-wave' : ''}
            style={{
              transformOrigin: '74px 76px',
              transform:
                pointing === 'right'
                  ? 'translate(4px, -4px) rotate(-24deg)'
                  : expression === 'SUCCESS'
                    ? 'translateY(-4px) rotate(-14deg)'
                    : undefined
            }}
          >
            <rect
              x="72"
              y="66"
              width="10"
              height="19"
              rx="5"
              fill="#223656"
              stroke={accentHex}
              strokeOpacity="0.45"
              strokeWidth="1.25"
            />
          </g>

          {/* Futuristic Metallic Torso Capsule */}
          <rect
            x="28"
            y="64"
            width="40"
            height="25"
            rx="12.5"
            fill="url(#sbBodyMetal)"
            stroke={accentHex}
            strokeOpacity="0.5"
            strokeWidth="1.5"
          />
          {/* Chest Core Badge */}
          <circle cx="48" cy="76.5" r="5" fill="#080F1D" stroke={accentHex} strokeWidth="1.3" />
          <circle cx="48" cy="76.5" r="2.2" fill={accentHex} />
        </g>

        {/* Robot Head (tilts smoothly toward cursor) */}
        <g ref={headRef} style={{ transformOrigin: '48px 46px' }}>
          {/* Antenna & Pulsing Glow */}
          <line x1="48" y1="9" x2="48" y2="19" stroke="#6E8DB0" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="48" cy="7.5" r="6.5" fill={accentHex} className="ss-anim-antenna" />
          <circle cx="48" cy="7.5" r="3.6" fill={accentHex} />

          {/* Ear Communication Modules */}
          <rect x="13" y="34" width="7" height="16" rx="3.5" fill="#2A4264" stroke={accentHex} strokeOpacity="0.55" strokeWidth="1.2" />
          <rect x="76" y="34" width="7" height="16" rx="3.5" fill="#2A4264" stroke={accentHex} strokeOpacity="0.55" strokeWidth="1.2" />

          {/* Metallic Rounded Shell */}
          <rect
            x="19"
            y="18"
            width="58"
            height="46"
            rx="18"
            fill="url(#sbHeadMetal)"
            stroke={accentHex}
            strokeOpacity={expression === 'SUCCESS' || expression === 'CURIOUS' ? '0.85' : '0.55'}
            strokeWidth="1.8"
          />

          {/* Metallic Top Reflection Highlight */}
          <path d="M31 22H65" stroke="#FFFFFF" strokeOpacity="0.32" strokeWidth="2.2" strokeLinecap="round" />

          {/* Dark Obsidian Glass Visor */}
          <rect
            x="24"
            y="25"
            width="48"
            height="33"
            rx="12"
            fill="url(#sbVisor)"
            stroke={accentHex}
            strokeOpacity="0.22"
            strokeWidth="1"
          />
          {/* Glass Diagonal Glint */}
          <path d="M29 29L37 29" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="2" strokeLinecap="round" />

          {/* Animated Eyebrows */}
          <g>
            {expression === 'CURIOUS' ? (
              <>
                <path d="M32 29.5Q37 26.8 42 29.2" stroke={accentHex} strokeWidth="1.6" strokeLinecap="round" />
                <path d="M54 29.8Q59 27.4 64 29.5" stroke={accentHex} strokeWidth="1.6" strokeLinecap="round" />
              </>
            ) : expression === 'CONCERNED' ? (
              <>
                <line x1="32" y1="29.5" x2="41.5" y2="32.2" stroke="#F2C66D" strokeWidth="1.8" strokeLinecap="round" />
                <line x1="64" y1="29.5" x2="54.5" y2="32.2" stroke="#F2C66D" strokeWidth="1.8" strokeLinecap="round" />
              </>
            ) : expression === 'GUIDING' ? (
              <>
                <line x1="32.5" y1="30.5" x2="41.5" y2="31.2" stroke={accentHex} strokeWidth="1.6" strokeLinecap="round" />
                <line x1="63.5" y1="30.5" x2="54.5" y2="31.2" stroke={accentHex} strokeWidth="1.6" strokeLinecap="round" />
              </>
            ) : null}
          </g>

          {/* Expressive Dual Eyes */}
          <g
            style={{
              transformOrigin: '48px 39px',
              transform: isBlinking ? 'scaleY(0.1)' : 'scaleY(1)',
              transition: 'transform 75ms ease-out'
            }}
          >
            {expression === 'SUCCESS' ? (
              <>
                <path d="M32 40.5C34.2 35.5 39.8 35.5 42 40.5" stroke="#4CE07B" strokeWidth="2.8" strokeLinecap="round" />
                <path d="M54 40.5C56.2 35.5 61.8 35.5 64 40.5" stroke="#4CE07B" strokeWidth="2.8" strokeLinecap="round" />
              </>
            ) : (
              <>
                <circle
                  ref={leftSocketRef}
                  cx="37"
                  cy="39"
                  r={expression === 'CURIOUS' ? 6.8 : 6.2}
                  fill={accentHex}
                  fillOpacity="0.16"
                  stroke={accentHex}
                  strokeOpacity="0.65"
                  strokeWidth="1.2"
                />
                <circle
                  ref={rightSocketRef}
                  cx="59"
                  cy="39"
                  r={expression === 'CURIOUS' ? 6.8 : 6.2}
                  fill={accentHex}
                  fillOpacity="0.16"
                  stroke={accentHex}
                  strokeOpacity="0.65"
                  strokeWidth="1.2"
                />

                <g ref={leftPupilRef} data-testid="swapbot-left-pupil">
                  <circle cx="37" cy="39" r="3.1" fill={accentHex} />
                  <circle cx="38.2" cy="37.8" r="1.05" fill="#F4F8FF" />
                </g>

                <g ref={rightPupilRef} data-testid="swapbot-right-pupil">
                  <circle cx="59" cy="39" r="3.1" fill={accentHex} />
                  <circle cx="60.2" cy="37.8" r="1.05" fill="#F4F8FF" />
                </g>
              </>
            )}
          </g>

          {/* Expressive Mouth */}
          {expression === 'THINKING' ? (
            <g>
              <circle cx="42.5" cy="51.5" r="1.6" fill={accentHex} />
              <circle cx="48" cy="51.5" r="1.6" fill={accentHex} opacity="0.7" />
              <circle cx="53.5" cy="51.5" r="1.6" fill={accentHex} opacity="0.4" />
            </g>
          ) : expression === 'CONCERNED' ? (
            <path d="M42.5 52.5Q48 49.5 53.5 52.5" stroke="#F2C66D" strokeWidth="1.9" strokeLinecap="round" />
          ) : expression === 'SUCCESS' || expression === 'GREETING' ? (
            <path d="M41.5 49.8Q48 54.8 54.5 49.8" stroke={accentHex} strokeWidth="2.1" strokeLinecap="round" />
          ) : expression === 'GUIDING' ? (
            <rect x="42.5" y="50" width="11" height="2.6" rx="1.3" fill={accentHex} />
          ) : (
            <path d="M43.5 50.8Q48 53 52.5 50.8" stroke={accentHex} strokeOpacity="0.9" strokeWidth="1.8" strokeLinecap="round" />
          )}
        </g>
      </svg>

      {/* Soft Ground Shadow */}
      <div className="w-11 h-2 rounded-full bg-black/45 blur-[3px] -mt-1.5 ss-anim-shadow" />
    </div>
  );
}
