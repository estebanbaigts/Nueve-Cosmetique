import { Link } from 'react-router';
import { useI18n } from '../i18n/context';

export function NotFoundPage() {
  const { t, href } = useI18n();
  return (
    <main id="main">
      <h1>{t.notFound.title}</h1>
      <p>{t.notFound.body}</p>
      <Link to={href()}>{t.notFound.back}</Link>
    </main>
  );
}
