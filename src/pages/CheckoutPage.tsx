import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { Packshot } from '../components/commerce/Packshot';
import { Footer } from '../components/layout/Footer';
import { getProduct } from '../data/products';
import { shipping, subtotal, total } from '../domain/cart';
import {
  createOrder,
  ORDER_KEY,
  validateCheckout,
  type CheckoutFields,
  type FieldErrors,
} from '../domain/order';
import { calm } from '../experience/scenes/scenes';
import { useScene } from '../experience/useScene';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useI18n } from '../i18n/context';
import { cart, useCart } from '../store/cart';

const EMPTY: CheckoutFields = { name: '', email: '', address: '', city: '', zip: '' };
const FIELDS: { key: keyof CheckoutFields; type: string; auto: string }[] = [
  { key: 'name', type: 'text', auto: 'name' },
  { key: 'email', type: 'email', auto: 'email' },
  { key: 'address', type: 'text', auto: 'street-address' },
  { key: 'zip', type: 'text', auto: 'postal-code' },
  { key: 'city', type: 'text', auto: 'address-level2' },
];

/** Demo checkout: contact and address only. There is no payment step and no card field. */
export function CheckoutPage() {
  const { t, locale, href, formatPrice } = useI18n();
  const navigate = useNavigate();
  const { lines } = useCart();
  const ref = useRef<HTMLElement>(null);
  const [fields, setFields] = useState(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  useScene(ref, calm, true);
  useDocumentTitle(t.meta.titles.checkout);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs = validateCheckout(fields);
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      document.getElementById(`co-${first}`)?.focus();
      return;
    }
    const order = createOrder(lines, fields.name);
    try {
      window.sessionStorage.setItem(ORDER_KEY, JSON.stringify(order));
    } catch {
      // The confirmation page then shows a generic thank-you.
    }
    cart.clear();
    navigate(href('/checkout/confirmation'));
  };

  return (
    <>
      <main ref={ref} id="main" className="page checkout">
        <header className="page-head">
          <h1 className="d">{t.checkout.title}</h1>
          <p className="demo-banner">{t.checkout.demo}</p>
        </header>
        {lines.length === 0 ? (
          <div className="shop-none">
            <p className="d">{t.checkout.empty}</p>
            <Link className="btn" to={href('/shop')}>
              {t.cart.browse}
            </Link>
          </div>
        ) : (
          <div className="checkout-grid">
            <form noValidate onSubmit={submit} aria-labelledby="co-contact">
              <h2 id="co-contact" className="d">
                {t.checkout.contact}
              </h2>
              {FIELDS.map((f) => {
                const err = errors[f.key];
                return (
                  <label key={f.key} className="field line-field">
                    <span>{t.checkout[f.key]}</span>
                    <input
                      id={`co-${f.key}`}
                      type={f.type}
                      autoComplete={f.auto}
                      value={fields[f.key]}
                      aria-invalid={err ? true : undefined}
                      aria-describedby={err ? `co-${f.key}-err` : undefined}
                      onChange={(e) => setFields({ ...fields, [f.key]: e.target.value })}
                    />
                    {err ? (
                      <small id={`co-${f.key}-err`} className="error">
                        {err === 'email' ? t.checkout.invalidEmail : t.checkout.required}
                      </small>
                    ) : null}
                  </label>
                );
              })}
              <p className="meta">{t.checkout.privacy}</p>
              <button type="submit" className="btn">
                {t.checkout.place}
              </button>
            </form>
            <aside aria-labelledby="co-summary" className="summary">
              <h2 id="co-summary" className="d">
                {t.checkout.summary}
              </h2>
              <ul>
                {lines.map((l) => {
                  const p = getProduct(l.id);
                  return (
                    <li key={l.id}>
                      <Packshot product={p} className="thumb" />
                      <span>
                        <b className="d">{p.name}</b>
                        <small className="meta">
                          {p.kind[locale]} · ×{l.qty}
                        </small>
                      </span>
                      <span className="price">{formatPrice(p.price * l.qty)}</span>
                    </li>
                  );
                })}
              </ul>
              <dl className="totals">
                <div>
                  <dt>{t.cart.subtotal}</dt>
                  <dd className="price">{formatPrice(subtotal(lines))}</dd>
                </div>
                <div>
                  <dt>{t.cart.shipping}</dt>
                  <dd className="price">
                    {shipping(lines) ? formatPrice(shipping(lines)) : t.cart.free}
                  </dd>
                </div>
                <div className="grand">
                  <dt>{t.cart.total}</dt>
                  <dd className="price">{formatPrice(total(lines))}</dd>
                </div>
              </dl>
            </aside>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
