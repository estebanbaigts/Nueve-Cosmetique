import { createContext, useContext } from 'react';
import type { Locale } from './locales';
import type { Messages } from './types';

export interface I18nValue {
  locale: Locale;
  t: Messages;
  formatPrice: (cents: number) => string;
  href: (path?: string) => string;
}

export const I18nContext = createContext<I18nValue | null>(null);

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n must be used inside <I18nProvider>');
  return value;
}
