import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { Wordmark } from '../components/layout/Wordmark';
import { ORDER_KEY, type DemoOrder } from '../domain/order';
import { finale } from '../experience/scenes/scenes';
import { useScene } from '../experience/useScene';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useI18n } from '../i18n/context';

function readOrder(): DemoOrder | null {
  try {
    const raw = window.sessionStorage.getItem(ORDER_KEY);
    return raw ? (JSON.parse(raw) as DemoOrder) : null;
  } catch {
    return null;
  }
}

export function ConfirmationPage() {
  const { t, href, formatPrice } = useI18n();
  const ref = useRef<HTMLElement>(null);
  const [order] = useState(readOrder);
  useScene(ref, (st, c) => finale(st, { ...c, pr: 0.32 }), true);
  useDocumentTitle(t.meta.titles.confirmation);

  return (
    <main ref={ref} id="main" className="page confirmation">
      <Wordmark className="confirm-mark" />
      <h1 className="d i">{t.confirmation.title}</h1>
      <p>{t.confirmation.body}</p>
      {order ? (
        <p className="meta">
          {t.confirmation.reference} : <b className="price">{order.reference}</b> ·{' '}
          {formatPrice(order.total)}
        </p>
      ) : null}
      <Link className="btn" to={href()}>
        {t.confirmation.back}
      </Link>
    </main>
  );
}
