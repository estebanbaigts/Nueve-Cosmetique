import { useRef } from 'react';
import { Link } from 'react-router';
import { calm } from '../experience/scenes/scenes';
import { useScene } from '../experience/useScene';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useI18n } from '../i18n/context';

export function NotFoundPage() {
  const { t, href } = useI18n();
  const ref = useRef<HTMLElement>(null);
  useScene(ref, calm, true);
  useDocumentTitle(t.notFound.title);
  return (
    <main ref={ref} id="main" className="page notfound">
      <h1 className="d">{t.notFound.title}</h1>
      <p>{t.notFound.body}</p>
      <Link className="btn" to={href()}>
        {t.notFound.back}
      </Link>
    </main>
  );
}
