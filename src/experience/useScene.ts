import { useEffect, useRef, type RefObject } from 'react';
import { useExperience } from './context';
import type { SceneFn } from './engine';

/**
 * Registers a scene for an element. The latest `fn` is always used, so it may
 * close over React state. `page` scenes apply when no section is under the
 * middle of the viewport.
 */
export function useScene(ref: RefObject<HTMLElement | null>, fn: SceneFn, page = false): void {
  const { engine } = useExperience();
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;
  });
  useEffect(() => {
    const el = ref.current;
    if (!engine || !el) return;
    return engine.register(el, () => fnRef.current, page);
  }, [engine, ref, page]);
}
