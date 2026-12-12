import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { getProduct } from '../../data/products';
import { FREE_SHIPPING_FROM, shipping, subtotal, total } from '../../domain/cart';
import { useI18n } from '../../i18n/context';
import { cart, useCart } from '../../store/cart';
import { Packshot } from './Packshot';
import { QtyStepper } from './QtyStepper';

/** The bag: a milk sheet sliding over the page, built on <dialog> for focus and Escape. */
export function CartDrawer() {
  const { t, locale, href, formatPrice } = useI18n();
  const { lines, open } = useCart();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const sub = subtotal(lines);
  const ship = shipping(lines);
  const close = () => cart.setOpen(false);

  return (
    <dialog
      ref={ref}
      className="drawer"
      aria-labelledby="drawer-title"
      onClose={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="drawer-sheet">
        <div className="drawer-head">
          <h2 id="drawer-title" className="d">
            {t.cart.title}
          </h2>
          <button type="button" className="textlink" onClick={close} aria-label={t.cart.close}>
            ✕
          </button>
        </div>
        {lines.length === 0 ? (
          <div className="drawer-empty">
            <p>{t.cart.empty}</p>
            <Link className="btn" to={href('/shop')} onClick={close}>
              {t.cart.browse}
            </Link>
          </div>
        ) : (
          <>
            <ul className="drawer-lines">
              {lines.map((line) => {
                const p = getProduct(line.id);
                return (
                  <li key={line.id} className="drawer-line">
                    <Packshot product={p} className="thumb" />
                    <div>
                      <Link className="d drawer-name" to={href(`/shop/${p.slug}`)} onClick={close}>
                        {p.name}
                      </Link>
                      <p className="meta">
                        {p.kind[locale]} · {p.volumeMl} ml
                      </p>
                      <div className="row">
                        <QtyStepper
                          value={line.qty}
                          onChange={(q) => cart.setQty(line.id, q)}
                          label={`${t.product.quantity} — ${p.name}`}
                        />
                        <button
                          type="button"
                          className="textlink"
                          onClick={() => cart.remove(line.id)}
                        >
                          <span aria-hidden="true">{t.cart.removeShort}</span>
                          <span className="sr">{t.cart.remove(p.name)}</span>
                        </button>
                      </div>
                    </div>
                    <span className="price">{formatPrice(p.price * line.qty)}</span>
                  </li>
                );
              })}
            </ul>
            <dl className="totals">
              <div>
                <dt>{t.cart.subtotal}</dt>
                <dd className="price">{formatPrice(sub)}</dd>
              </div>
              <div>
                <dt>{t.cart.shipping}</dt>
                <dd className="price">{ship === 0 ? t.cart.free : formatPrice(ship)}</dd>
              </div>
              <div className="grand">
                <dt>{t.cart.total}</dt>
                <dd className="price" data-testid="cart-total">
                  {formatPrice(total(lines))}
                </dd>
              </div>
            </dl>
            {ship > 0 ? (
              <p className="meta">{t.cart.freeFrom(formatPrice(FREE_SHIPPING_FROM))}</p>
            ) : null}
            <Link className="btn" to={href('/checkout')} onClick={close}>
              {t.cart.checkout}
            </Link>
            <p className="demo-note">{t.checkout.demo}</p>
          </>
        )}
      </div>
    </dialog>
  );
}
