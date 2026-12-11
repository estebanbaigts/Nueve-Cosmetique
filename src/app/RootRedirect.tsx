import { Navigate } from 'react-router';
import { LOCALE_STORAGE_KEY, resolvePreferredLocale } from '../i18n/locales';

function readStoredLocale(): string | null {
  try {
    return window.localStorage.getItem(LOCALE_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function RootRedirect() {
  const locale = resolvePreferredLocale(readStoredLocale(), navigator.languages);
  return <Navigate to={`/${locale}`} replace />;
}
