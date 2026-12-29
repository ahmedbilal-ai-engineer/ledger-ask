import { useEffect, useState } from 'react';

export const EASE = [0.22, 1, 0.36, 1] as const;

export const PAGE_VARIANTS = {
  initial: {
    opacity: 0,
    y: 8,
    filter: 'blur(4px)',
  },
  animate: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: {
      duration: 0.24,
      ease: EASE,
    },
  },
  exit: {
    opacity: 0,
    y: -6,
    filter: 'blur(4px)',
    transition: {
      duration: 0.16,
      ease: EASE,
    },
  },
};

export function useCountUp(target: number | null, durationMs = 700): number | null {
  const [display, setDisplay] = useState<number | null>(target === null ? null : 0);

  useEffect(() => {
    if (target === null || !Number.isFinite(target)) {
      setDisplay(null);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || target === 0) {
      setDisplay(target);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    function tick(now: number) {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / durationMs, 1);
      // Cubic ease-out matching [0.22, 1, 0.36, 1] feel
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(target! * eased);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setDisplay(target);
      }
    }

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return display;
}
