import { Link, useLocation } from 'react-router';
import { useI18n } from '../i18n/context';
import { switchLocaleInPath } from '../i18n/locales';

export function HomePage() {
  const { locale, t } = useI18n();
  const { pathname } = useLocation();
  const other = locale === 'fr' ? 'en' : 'fr';

  return (
    <main id="main">
      <h1>{t.meta.siteName}</h1>
      <p>{t.meta.signature}</p>
      <Link to={switchLocaleInPath(pathname, other)} aria-label={t.language.switchToLabel}>
        {t.language.switchTo}
      </Link>
    </main>
  );
}
