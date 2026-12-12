import { Link } from 'react-router';
import { useI18n } from '../../i18n/context';
import { Wordmark } from './Wordmark';

export function Footer({ compact = false }: { compact?: boolean }) {
  const { t, href } = useI18n();
  return (
    <footer className={`site-footer ${compact ? 'compact' : ''}`}>
      {compact ? null : (
        <>
          <Wordmark />
          <p className="d i footer-sig">{t.meta.signature}</p>
        </>
      )}
      <nav aria-label={t.nav.label} className="row footer-nav">
        <Link to={href('/shop')}>{t.nav.shop}</Link>
        <Link to={`${href()}#rituel`}>{t.nav.ritual}</Link>
      </nav>
      <p className="demo-note">{t.footer.demo}</p>
      <p className="demo-note">{t.footer.credit}</p>
    </footer>
  );
}
