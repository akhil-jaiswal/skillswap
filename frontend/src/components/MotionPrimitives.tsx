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

const REDUCED_MOTION_STORAGE_KEY = 'skillswap_reduced_motion';

interface MotionPreferencesContextValue {
  reducedMotion: boolean;
  userReducedMotion: boolean;
  setUserReducedMotion: (value: boolean) => void;
}

const MotionPreferencesContext = createContext<MotionPreferencesContextValue>({
  reducedMotion: false,
  userReducedMotion: false,
  setUserReducedMotion: () => {}
});

export function MotionPreferencesProvider({ children }: { children: ReactNode }) {
  const osReduced = Boolean(useReducedMotion());
  const [userReducedMotion, setUserReducedMotion] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(REDUCED_MOTION_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const reducedMotion = osReduced || userReducedMotion;

  useEffect(() => {
    try {
      window.localStorage.setItem(REDUCED_MOTION_STORAGE_KEY, String(userReducedMotion));
    } catch {
      // Ignore storage access issues
    }
    document.documentElement.setAttribute(
      'data-reduced-motion',
      reducedMotion ? 'true' : 'false'
    );
  }, [reducedMotion, userReducedMotion]);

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
      value={{ reducedMotion, userReducedMotion, setUserReducedMotion }}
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
  const { reducedMotion } = useMotionPreferences();

  if (reducedMotion) {
    return <div key={routeKey}>{children}</div>;
  }

  return (
    <motion.div
      key={routeKey}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerRevealItem({
  index,
  className = '',
  children
}: {
  index: number;
  className?: string;
  children: ReactNode;
}) {
  const { reducedMotion } = useMotionPreferences();
  const cappedDelay = Math.min(index, 8) * 0.035;

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: cappedDelay, ease: [0.22, 1, 0.36, 1] }}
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
  const { reducedMotion } = useMotionPreferences();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);

  const handleMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !tilt || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * 5; // clamped ~2.5deg
    const rotateX = (0.5 - py) * 5; // clamped ~2.5deg

    cardRef.current.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-2px)`;
    if (glowRef.current) {
      glowRef.current.style.opacity = '1';
      glowRef.current.style.background = `radial-gradient(280px circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(85, 229, 223, 0.11), transparent 70%)`;
    }
  };

  const handleMouseLeave = () => {
    if (cardRef.current) {
      cardRef.current.style.transform = '';
    }
    if (glowRef.current) {
      glowRef.current.style.opacity = '0';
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
      duration: 0.3,
      ease: 'easeOut',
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
