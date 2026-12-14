import { useRef, type ButtonHTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import { useMotionPreferences } from './MotionPrimitives.tsx';

interface MagneticButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  maxShiftPx?: number;
}

export function MagneticButton({
  children,
  className = '',
  maxShiftPx = 6,
  disabled,
  onMouseMove,
  onMouseLeave,
  ...rest
}: MagneticButtonProps) {
  const { reducedMotion, isCinematic } = useMotionPreferences();
  const contentRef = useRef<HTMLSpanElement | null>(null);
  const sheenRef = useRef<HTMLSpanElement | null>(null);

  const handleMouseMove = (e: MouseEvent<HTMLButtonElement>) => {
    onMouseMove?.(e);
    if (reducedMotion || disabled || !contentRef.current) return;
    if (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) {
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const scale = isCinematic ? maxShiftPx : maxShiftPx * 0.5;
    const dx = (px - 0.5) * 2 * scale;
    const dy = (py - 0.5) * 2 * scale;

    contentRef.current.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;

    if (sheenRef.current) {
      sheenRef.current.style.opacity = '1';
      sheenRef.current.style.background = `radial-gradient(120px circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(255, 255, 255, 0.28), transparent 72%)`;
    }
  };

  const handleMouseLeave = (e: MouseEvent<HTMLButtonElement>) => {
    onMouseLeave?.(e);
    if (contentRef.current) {
      contentRef.current.style.transform = '';
    }
    if (sheenRef.current) {
      sheenRef.current.style.opacity = '0';
    }
  };

  return (
    <button
      {...rest}
      disabled={disabled}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative overflow-hidden ${className}`}
    >
      <span
        ref={sheenRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 z-0"
      />
      <span
        ref={contentRef}
        data-testid="magnetic-content"
        className="relative z-10 inline-flex items-center justify-center gap-2 transition-transform duration-200 ease-out will-change-transform"
      >
        {children}
      </span>
    </button>
  );
}
