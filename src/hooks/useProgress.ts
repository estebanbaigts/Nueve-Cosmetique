import { useEffect, useRef, type RefObject } from 'react';

/** Same measure as the engine: progress of a tall section scrolling past a sticky stage. */
export function sectionProgress(el: HTMLElement): number {
  const r = el.getBoundingClientRect();
  const travel = r.height - window.innerHeight;
  const p = travel > 1 ? -r.top / travel : (window.innerHeight / 2 - r.top) / r.height;
  return Math.min(1, Math.max(0, p));
}

/**
 * Writes the scroll progress of `ref` into the CSS variable --p (no React
 * render) and calls `onChange` on every frame where it moved.
 */
export function useProgress(
  ref: RefObject<HTMLElement | null>,
  onChange?: (p: number) => void,
): void {
  const cb = useRef(onChange);
  useEffect(() => {
    cb.current = onChange;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    let last = -1;
    const update = () => {
      raf = 0;
      const p = sectionProgress(el);
      if (Math.abs(p - last) < 0.0005) return;
      last = p;
      el.style.setProperty('--p', p.toFixed(4));
      cb.current?.(p);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [ref]);
}
