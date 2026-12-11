import { Outlet, useParams } from 'react-router';
import { I18nProvider } from '../i18n/I18nProvider';
import { DEFAULT_LOCALE, isLocale } from '../i18n/locales';
import { NotFoundPage } from '../pages/NotFoundPage';

export function LocaleLayout() {
  const { locale } = useParams();

  if (!isLocale(locale)) {
    return (
      <I18nProvider locale={DEFAULT_LOCALE}>
        <NotFoundPage />
      </I18nProvider>
    );
  }

  return (
    <I18nProvider locale={locale}>
      <Outlet />
    </I18nProvider>
  );
}
