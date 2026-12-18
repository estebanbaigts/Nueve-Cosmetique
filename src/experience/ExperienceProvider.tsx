import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ExperienceContext, type ExperienceValue, type IntroPhase } from './context';
import { Engine } from './engine';
import { loadFonts } from './fonts';
import { qualityFromQuery, type QualityProfile } from './gl/quality';

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

interface Props {
  children: ReactNode;
  quality?: QualityProfile;
  preserve?: boolean;
}

/**
 * Mounts the single fixed WebGL canvas for the whole visit. Pages and sections
 * register scenes with the engine (see useScene). If WebGL2 is missing or the
 * shader fails, `glOk` becomes false and components render their fallbacks.
 */
export function ExperienceProvider({ children, quality, preserve }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [engine, setEngine] = useState<Engine | null>(null);
  const [glOk, setGlOk] = useState<boolean | null>(null);
  const [intro, setIntro] = useState<IntroPhase>('none');
  const [reduced] = useState(prefersReducedMotion);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let instance: Engine | null = null;
    try {
      instance = new Engine(canvas, {
        reduced,
        quality: quality ?? qualityFromQuery(window.location.search),
        snap: new URLSearchParams(window.location.search).has('snap'),
        noModels: new URLSearchParams(window.location.search).get('models') === 'off',
        preserve: preserve ?? new URLSearchParams(window.location.search).has('studio'),
      });
    } catch (error) {
      console.warn(
        'NUVÉ: WebGL experience disabled —',
        error instanceof Error ? error.message : error,
      );
    }
    if (!instance) {
      document.documentElement.classList.add('nogl');
      setGlOk(false);
      return;
    }
    const e = instance;
    e.onFail = (error) => {
      console.warn('NUVÉ: WebGL experience disabled —', error.message);
      e.dispose();
      document.documentElement.classList.add('nogl');
      setEngine(null);
      setGlOk(false);
    };
    e.onIntroReveal = () => setIntro('revealed');
    e.onIntroEnd = () => setIntro('done');
    e.start();
    if (import.meta.env.DEV) {
      // for the screenshot scripts: frames drawn and models ready
      (window as unknown as { __nuve: unknown }).__nuve = {
        frames: () => e.frameCount,
        models: () => e.modelsReady,
        foot: () => e.footprints,
        resolution: () => e.resolution,
        adaptive: () => e.adaptiveLevel,
        manual: (on: boolean) => e.setManualClock(on),
        advance: (s: number) => e.advance(s),
      };
    }
    let alive = true;
    void loadFonts().then(() => {
      if (alive) e.fontsLoaded();
    });
    setEngine(e);
    setGlOk(true);
    return () => {
      alive = false;
      e.dispose();
      setEngine(null);
    };
  }, [reduced, quality, preserve]);

  const value = useMemo<ExperienceValue>(
    () => ({ engine, glOk, reduced, intro, setIntro }),
    [engine, glOk, reduced, intro],
  );

  return (
    <ExperienceContext.Provider value={value}>
      <canvas ref={canvasRef} className="stage-canvas" aria-hidden="true" />
      {children}
    </ExperienceContext.Provider>
  );
}
