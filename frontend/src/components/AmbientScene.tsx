import { useEffect, useRef } from 'react';
import { useMotionPreferences } from './MotionPrimitives.tsx';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hue: 'cyan' | 'violet' | 'gold';
  alpha: number;
}

export function AmbientScene() {
  const { motionMode, reducedMotion, isCinematic } = useMotionPreferences();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const spotlightRef = useRef<HTMLDivElement | null>(null);
  const parallaxFarRef = useRef<HTMLDivElement | null>(null);
  const parallaxNearRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Cursor-responsive ambient spotlight & subtle parallax (zero React rerenders)
  useEffect(() => {
    if (reducedMotion) return;
    const isCoarse =
      typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
    if (isCoarse) return;

    let targetX = window.innerWidth * 0.55;
    let targetY = window.innerHeight * 0.25;
    let curX = targetX;
    let curY = targetY;
    let rafId: number | null = null;
    let active = false;

    const tick = () => {
      rafId = null;
      if (document.hidden) return;

      curX += (targetX - curX) * 0.1;
      curY += (targetY - curY) * 0.1;

      if (spotlightRef.current) {
        const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
        const alpha1 = isDark ? (isCinematic ? 0.14 : 0.08) : isCinematic ? 0.16 : 0.09;
        const alpha2 = isDark ? (isCinematic ? 0.09 : 0.05) : isCinematic ? 0.1 : 0.05;
        const color1 = isDark ? `rgba(85, 229, 223, ${alpha1})` : `rgba(14, 165, 233, ${alpha1})`;
        const color2 = isDark ? `rgba(129, 140, 248, ${alpha2})` : `rgba(139, 92, 246, ${alpha2})`;
        spotlightRef.current.style.background = `radial-gradient(520px circle at ${curX.toFixed(0)}px ${curY.toFixed(0)}px, ${color1}, ${color2} 42%, transparent 74%)`;
      }

      const normX = curX / Math.max(1, window.innerWidth) - 0.5;
      const normY = curY / Math.max(1, window.innerHeight) - 0.5;
      const farDepth = isCinematic ? 16 : 8;
      const nearDepth = isCinematic ? 28 : 14;

      if (parallaxFarRef.current) {
        parallaxFarRef.current.style.transform = `translate3d(${(-normX * farDepth).toFixed(1)}px, ${(-normY * farDepth).toFixed(1)}px, 0)`;
      }
      if (parallaxNearRef.current) {
        parallaxNearRef.current.style.transform = `translate3d(${(normX * nearDepth).toFixed(1)}px, ${(normY * nearDepth).toFixed(1)}px, 0)`;
      }

      if (active && (Math.abs(targetX - curX) > 0.4 || Math.abs(targetY - curY) > 0.4)) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const schedule = () => {
      if (rafId === null && !document.hidden) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      active = true;
      schedule();
    };

    const onVisibility = () => {
      if (document.hidden && rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!document.hidden && active) {
        schedule();
      }
    };

    schedule();
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isCinematic, reducedMotion]);

  // Sparse lightweight particle field in Canvas (paused when hidden or minimal)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reducedMotion) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const count = isCinematic ? 24 : 9;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particles: Particle[] = Array.from({ length: count }, (_, idx) => ({
      x: ((idx * 193) % 100) / 100 * width,
      y: ((idx * 137) % 100) / 100 * height,
      vx: ((idx % 3) - 1) * 0.14 + (idx % 2 === 0 ? 0.08 : -0.07),
      vy: -0.12 - (idx % 4) * 0.05,
      r: idx % 3 === 0 ? 1.8 : 1.15,
      hue: idx % 5 === 0 ? 'gold' : idx % 2 === 0 ? 'cyan' : 'violet',
      alpha: 0.25 + (idx % 4) * 0.12
    }));

    let rafId: number | null = null;
    const drawFrame = () => {
      rafId = null;
      if (document.hidden) return;
      ctx.clearRect(0, 0, width, height);
      const isDark = document.documentElement.getAttribute('data-theme') !== 'light';

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) p.y = height + 10;
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        const color =
          p.hue === 'cyan'
            ? isDark
              ? `rgba(85, 229, 223, ${p.alpha})`
              : `rgba(8, 145, 178, ${p.alpha * 0.65})`
            : p.hue === 'violet'
              ? isDark
                ? `rgba(129, 140, 248, ${p.alpha})`
                : `rgba(99, 102, 241, ${p.alpha * 0.55})`
              : isDark
                ? `rgba(242, 198, 109, ${p.alpha * 0.9})`
                : `rgba(217, 155, 38, ${p.alpha * 0.6})`;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    const onVisibility = () => {
      if (document.hidden && rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!document.hidden && rafId === null) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isCinematic, reducedMotion]);

  return (
    <div
      ref={rootRef}
      data-testid="ambient-scene"
      data-motion-mode={motionMode}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[var(--ss-z-ambient)] overflow-hidden select-none"
    >
      {/* Far Aurora Parallax Layer */}
      <div
        ref={parallaxFarRef}
        className="absolute inset-0 transition-transform duration-300 ease-out"
      >
        {/* Top-left Cyan / Ice-Blue Field */}
        <div
          className="ss-aurora-field-a absolute -top-[18%] -left-[10%] w-[58vw] h-[54vh] rounded-full blur-[90px]"
          style={{
            background:
              'radial-gradient(circle, rgba(85, 229, 223, 0.24) 0%, rgba(45, 212, 191, 0.1) 50%, transparent 75%)'
          }}
        />
        {/* Top-right Violet / Lavender Field */}
        <div
          className="ss-aurora-field-b absolute -top-[10%] -right-[8%] w-[52vw] h-[52vh] rounded-full blur-[95px]"
          style={{
            background:
              'radial-gradient(circle, rgba(129, 140, 248, 0.24) 0%, rgba(99, 102, 241, 0.08) 55%, transparent 78%)'
          }}
        />
      </div>

      {/* Near Aurora Parallax Layer + Perspective Grid */}
      <div
        ref={parallaxNearRef}
        className="absolute inset-0 transition-transform duration-300 ease-out"
      >
        {/* Lower Teal Aura */}
        <div
          className="ss-aurora-field-c absolute bottom-[-16%] left-[24%] w-[56vw] h-[44vh] rounded-full blur-[90px]"
          style={{
            background:
              'radial-gradient(circle, rgba(45, 212, 191, 0.16) 0%, rgba(85, 229, 223, 0.05) 55%, transparent 78%)'
          }}
        />

        {/* Subtle Perspective Spatial Grid */}
        <div
          className="hidden sm:block absolute inset-x-[-10%] bottom-[-8%] h-[46vh] opacity-[0.28] dark:opacity-[0.22]"
          style={{
            transform: 'perspective(900px) rotateX(64deg)',
            transformOrigin: 'bottom center',
            backgroundImage:
              'linear-gradient(to right, rgba(85, 229, 223, 0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(129, 140, 248, 0.16) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
            maskImage: 'radial-gradient(ellipse 75% 85% at 50% 80%, black 15%, transparent 78%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 75% 85% at 50% 80%, black 15%, transparent 78%)'
          }}
        />
      </div>

      {/* Cursor-Responsive Ambient Spotlight */}
      {!reducedMotion && (
        <div ref={spotlightRef} className="absolute inset-0 transition-opacity duration-300" />
      )}

      {/* Sparse Canvas Particles */}
      {!reducedMotion && <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />}
    </div>
  );
}
