import { useEffect, useMemo, type ReactNode } from 'react';
import { I18nContext, type I18nValue } from './context';
import { formatPrice } from './format';
import { LOCALE_STORAGE_KEY, type Locale } from './locales';
import { MESSAGES } from './messages';

interface I18nProviderProps {
  locale: Locale;
  children: ReactNode;
}

export function I18nProvider({ locale, children }: I18nProviderProps) {
  const value = useMemo<I18nValue>(
    () => ({
      locale,
      t: MESSAGES[locale],
      formatPrice: (cents) => formatPrice(cents, locale),
      href: (path = '') => `/${locale}${path}`,
    }),
    [locale],
  );

  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Storage can be unavailable (private mode, quota); the URL still carries the locale.
    }
  }, [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
