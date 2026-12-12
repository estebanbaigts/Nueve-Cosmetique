import { useEffect } from 'react';
import { Outlet, useLocation, useParams } from 'react-router';
import { CartDrawer } from '../components/commerce/CartDrawer';
import { Header } from '../components/layout/Header';
import { useI18n } from '../i18n/context';
import { I18nProvider } from '../i18n/I18nProvider';
import { DEFAULT_LOCALE, isLocale } from '../i18n/locales';
import { NotFoundPage } from '../pages/NotFoundPage';

function Chrome() {
  const { t } = useI18n();
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el) {
        el.scrollIntoView();
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return (
    <>
      <a className="skiplink" href="#main">
        {t.nav.skipLink}
      </a>
      <Header />
      <Outlet />
      <CartDrawer />
    </>
  );
}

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
      <Chrome />
    </I18nProvider>
  );
}
