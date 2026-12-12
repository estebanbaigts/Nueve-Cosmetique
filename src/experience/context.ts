import { createContext, useContext } from 'react';
import type { Engine } from './engine';

export type IntroPhase = 'none' | 'playing' | 'revealed' | 'done';

export interface ExperienceValue {
  engine: Engine | null;
  /** null while checking, false when WebGL2 is unavailable or failed. */
  glOk: boolean | null;
  reduced: boolean;
  intro: IntroPhase;
  setIntro: (phase: IntroPhase) => void;
}

export const ExperienceContext = createContext<ExperienceValue | null>(null);

export function useExperience(): ExperienceValue {
  const value = useContext(ExperienceContext);
  if (!value) throw new Error('useExperience must be used inside <ExperienceProvider>');
  return value;
}
