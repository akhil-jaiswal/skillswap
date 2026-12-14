import { animate, motion, useReducedMotion } from 'framer-motion';
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode
} from 'react';

export type MotionMode = 'cinematic' | 'balanced' | 'minimal';

const MOTION_MODE_STORAGE_KEY = 'skillswap_motion_mode';
const LEGACY_REDUCED_KEY = 'skillswap_reduced_motion';

interface MotionPreferencesContextValue {
  motionMode: MotionMode;
  setMotionMode: (mode: MotionMode) => void;
  reducedMotion: boolean;
  isCinematic: boolean;
  osReducedMotion: boolean;
}

const MotionPreferencesContext = createContext<MotionPreferencesContextValue>({
  motionMode: 'cinematic',
  setMotionMode: () => {},
  reducedMotion: false,
  isCinematic: true,
  osReducedMotion: false
});

function readInitialMotionMode(osReduced: boolean): MotionMode {
  try {
    const saved = window.localStorage.getItem(MOTION_MODE_STORAGE_KEY);
    if (saved === 'cinematic' || saved === 'balanced' || saved === 'minimal') {
      return saved;
    }
    if (window.localStorage.getItem(LEGACY_REDUCED_KEY) === 'true') {
      return 'minimal';
    }
  } catch {
    // Ignore storage read errors
  }
  return osReduced ? 'minimal' : 'cinematic';
}

export function MotionPreferencesProvider({ children }: { children: ReactNode }) {
  const osReducedMotion = Boolean(useReducedMotion());
  const [motionMode, setMotionModeState] = useState<MotionMode>(() =>
    readInitialMotionMode(osReducedMotion)
  );

  // Respect OS reduced-motion when user hasn't stored an explicit override
  useEffect(() => {
    try {
      const explicit = window.localStorage.getItem(MOTION_MODE_STORAGE_KEY);
      if (!explicit && osReducedMotion) {
        setMotionModeState('minimal');
      }
    } catch {
      if (osReducedMotion) setMotionModeState('minimal');
    }
  }, [osReducedMotion]);

  const setMotionMode = (mode: MotionMode) => {
    setMotionModeState(mode);
    try {
      window.localStorage.setItem(MOTION_MODE_STORAGE_KEY, mode);
      window.localStorage.setItem(LEGACY_REDUCED_KEY, String(mode === 'minimal'));
    } catch {
      // Ignore storage write errors
    }
  };

  const effectiveMode: MotionMode =
    osReducedMotion && !window.localStorage.getItem(MOTION_MODE_STORAGE_KEY)
      ? 'minimal'
      : motionMode;

  const reducedMotion = effectiveMode === 'minimal';
  const isCinematic = effectiveMode === 'cinematic';

  useEffect(() => {
    document.documentElement.setAttribute('data-motion-mode', effectiveMode);
    document.documentElement.setAttribute('data-reduced-motion', String(reducedMotion));
  }, [effectiveMode, reducedMotion]);

  useEffect(() => {
    const onVisibility = () => {
      document.documentElement.classList.toggle('ss-tab-hidden', document.hidden);
    };
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  return (
    <MotionPreferencesContext.Provider
      value={{
        motionMode: effectiveMode,
        setMotionMode,
        reducedMotion,
        isCinematic,
        osReducedMotion
      }}
    >
      {children}
    </MotionPreferencesContext.Provider>
  );
}

export function useMotionPreferences() {
  return useContext(MotionPreferencesContext);
}

export function PageTransition({
  routeKey,
  children
}: {
  routeKey: string;
  children: ReactNode;
}) {
  const { reducedMotion, isCinematic } = useMotionPreferences();

  if (reducedMotion) {
    return <div key={routeKey}>{children}</div>;
  }

  return (
    <motion.div
      key={routeKey}
      initial={{ opacity: 0, y: isCinematic ? 14 : 6, scale: isCinematic ? 0.992 : 1 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: isCinematic ? 0.3 : 0.2, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerRevealItem({
  index,
  baseDelay = 0,
  className = '',
  children
}: {
  index: number;
  baseDelay?: number;
  className?: string;
  children: ReactNode;
}) {
  const { reducedMotion, isCinematic } = useMotionPreferences();
  const cappedDelay = baseDelay + Math.min(index, 8) * (isCinematic ? 0.05 : 0.03);

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: cappedDelay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function InteractiveCard({
  children,
  className = '',
  tilt = true
}: {
  children: ReactNode;
  className?: string;
  tilt?: boolean;
}) {
  const { reducedMotion, isCinematic } = useMotionPreferences();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const borderGlowRef = useRef<HTMLDivElement | null>(null);

  const handleMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !tilt || !cardRef.current) return;
    if (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) {
      return;
    }

    const rect = cardRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const maxTiltDeg = isCinematic ? 3.8 : 2.0;
    const rotateY = (px - 0.5) * 2 * maxTiltDeg;
    const rotateX = (0.5 - py) * 2 * maxTiltDeg;

    cardRef.current.style.transform = `perspective(960px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-3px)`;

    const pctX = (px * 100).toFixed(1);
    const pctY = (py * 100).toFixed(1);
    if (glowRef.current) {
      glowRef.current.style.opacity = '1';
      glowRef.current.style.background = `radial-gradient(300px circle at ${pctX}% ${pctY}%, rgba(85, 229, 223, ${isCinematic ? '0.14' : '0.08'}), transparent 70%)`;
    }
    if (borderGlowRef.current && isCinematic) {
      borderGlowRef.current.style.opacity = '1';
      borderGlowRef.current.style.background = `radial-gradient(240px circle at ${pctX}% ${pctY}%, rgba(85, 229, 223, 0.35), rgba(129, 140, 248, 0.16) 45%, transparent 72%)`;
    }
  };

  const handleMouseLeave = () => {
    if (cardRef.current) {
      cardRef.current.style.transform = '';
    }
    if (glowRef.current) {
      glowRef.current.style.opacity = '0';
    }
    if (borderGlowRef.current) {
      borderGlowRef.current.style.opacity = '0';
    }
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative overflow-hidden transition-[transform,box-shadow,border-color] duration-200 will-change-transform ${className}`}
    >
      <div
        ref={borderGlowRef}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px rounded-[inherit] opacity-0 transition-opacity duration-200 z-0"
      />
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 z-0"
      />
      <div className="relative z-10 h-full flex flex-col justify-between">{children}</div>
    </div>
  );
}

export function AnimatedNumber({
  value,
  prefix = '',
  suffix = ''
}: {
  value: number;
  prefix?: string;
  suffix?: string;
}) {
  const { reducedMotion } = useMotionPreferences();
  const [displayValue, setDisplayValue] = useState<number>(value);
  const previousRef = useRef<number>(value);

  useEffect(() => {
    if (reducedMotion || previousRef.current === value) {
      previousRef.current = value;
      setDisplayValue(value);
      return;
    }

    const from = previousRef.current;
    previousRef.current = value;
    const controls = animate(from, value, {
      duration: 0.42,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        setDisplayValue(Math.round(latest));
      },
      onComplete: () => {
        setDisplayValue(value);
      }
    });

    return () => controls.stop();
  }, [reducedMotion, value]);

  return (
    <>
      {prefix}
      {displayValue}
      {suffix}
    </>
  );
}
