import { Link, useLocation } from 'react-router';
import { itemCount } from '../../domain/cart';
import { useI18n } from '../../i18n/context';
import { switchLocaleInPath } from '../../i18n/locales';
import { cart, useCart } from '../../store/cart';
import { Wordmark } from './Wordmark';

export function Header() {
  const { t, locale, href } = useI18n();
  const { pathname, search, hash } = useLocation();
  const { lines } = useCart();
  const count = itemCount(lines);
  const other = locale === 'fr' ? 'en' : 'fr';
  const home = pathname === `/${locale}` || pathname === `/${locale}/`;

  return (
    <header className="site-header chrome">
      <Link className="logo" to={href()} aria-label={t.nav.home}>
        <Wordmark />
      </Link>
      <nav aria-label={t.nav.label} className="site-nav">
        {home ? (
          <>
            <a href="#matiere">{t.nav.matter}</a>
            <a href="#collection">{t.nav.collection}</a>
            <a href="#rituel">{t.nav.ritual}</a>
          </>
        ) : null}
        <Link
          to={href('/shop')}
          aria-current={pathname.startsWith(`/${locale}/shop`) ? 'page' : undefined}
        >
          {t.nav.shop}
        </Link>
      </nav>
      <Link
        className="lang"
        to={`${switchLocaleInPath(pathname, other)}${search}${hash}`}
        lang={other}
      >
        {other.toUpperCase()}
        <span className="sr"> — {t.language.switchToLabel}</span>
      </Link>
      <button
        type="button"
        className="cart-button"
        aria-haspopup="dialog"
        onClick={() => cart.setOpen(true)}
      >
        <span>{t.nav.cart}</span>
        <b key={count} className="cart-count">
          {count}
        </b>
        <span className="sr"> {t.nav.itemsWord(count)}</span>
      </button>
    </header>
  );
}
