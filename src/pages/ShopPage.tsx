import { useMemo, useRef } from 'react';
import { Link, useSearchParams } from 'react-router';
import { AddButton } from '../components/commerce/AddButton';
import { Packshot } from '../components/commerce/Packshot';
import { Footer } from '../components/layout/Footer';
import { PRODUCTS, type Moment, type Step } from '../data/products';
import { calm } from '../experience/scenes/scenes';
import { useScene } from '../experience/useScene';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useI18n } from '../i18n/context';
import { filterProducts, SORTS, type SortId } from '../domain/catalog';

const STEPS: Step[] = ['cleanse', 'treat', 'moisturize'];
const MOMENTS: Moment[] = ['morning', 'evening'];

export function ShopPage() {
  const { t, locale, href, formatPrice } = useI18n();
  const ref = useRef<HTMLElement>(null);
  useScene(ref, calm, true);
  useDocumentTitle(t.meta.titles.shop);
  const [params, setParams] = useSearchParams();
  const step = params.get('step') as Step | null;
  const moment = params.get('moment') as Moment | null;
  const q = params.get('q') ?? '';
  const sortParam = params.get('sort');
  const sort: SortId = SORTS.includes(sortParam as SortId) ? (sortParam as SortId) : 'ritual';

  const list = useMemo(
    () => filterProducts(PRODUCTS, { step, moment, query: q, sort, locale }),
    [step, moment, q, sort, locale],
  );

  const update = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  return (
    <>
      <main ref={ref} id="main" className="page shop">
        <header className="page-head">
          <h1 className="d">{t.shop.title}</h1>
          <p className="lead">{t.shop.intro}</p>
        </header>

        <form
          className="filters"
          role="search"
          onSubmit={(e) => e.preventDefault()}
          aria-label={t.shop.filters}
        >
          <fieldset>
            <legend className="meta">{t.shop.stepLabel}</legend>
            <button type="button" aria-pressed={!step} onClick={() => update('step', null)}>
              {t.shop.all}
            </button>
            {STEPS.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={step === s}
                onClick={() => update('step', s)}
              >
                {t.product.steps[s]}
              </button>
            ))}
          </fieldset>
          <fieldset>
            <legend className="meta">{t.shop.momentLabel}</legend>
            <button type="button" aria-pressed={!moment} onClick={() => update('moment', null)}>
              {t.shop.all}
            </button>
            {MOMENTS.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={moment === m}
                onClick={() => update('moment', m)}
              >
                {t.product.moments[m]}
              </button>
            ))}
          </fieldset>
          <label className="field">
            <span className="meta">{t.shop.search}</span>
            <input
              type="search"
              value={q}
              placeholder={t.shop.searchPlaceholder}
              onChange={(e) => update('q', e.target.value || null)}
            />
          </label>
          <label className="field">
            <span className="meta">{t.shop.sort}</span>
            <select
              value={sort}
              onChange={(e) => update('sort', e.target.value === 'ritual' ? null : e.target.value)}
            >
              {SORTS.map((s) => (
                <option key={s} value={s}>
                  {t.shop.sorts[s]}
                </option>
              ))}
            </select>
          </label>
        </form>

        <p className="meta results" aria-live="polite">
          {t.shop.results(list.length)}
        </p>

        {list.length === 0 ? (
          <div className="shop-none">
            <p className="d">{t.shop.none}</p>
            <button
              type="button"
              className="textlink"
              onClick={() => setParams({}, { replace: true })}
            >
              {t.shop.reset}
            </button>
          </div>
        ) : (
          <ul className="shop-list">
            {list.map((p, i) => (
              <li key={p.id} className={`shop-item ${i % 2 ? 'flip' : ''}`}>
                <Link
                  to={href(`/shop/${p.slug}`)}
                  className="shop-visual"
                  tabIndex={-1}
                  aria-hidden="true"
                >
                  <Packshot product={p} eager={i < 2} />
                </Link>
                <div className="shop-text">
                  <p className="meta">
                    {t.product.steps[p.step]} ·{' '}
                    {p.moments.map((m) => t.product.moments[m]).join(' & ')}
                  </p>
                  <h2 className="d">
                    <Link to={href(`/shop/${p.slug}`)}>{p.name}</Link>
                  </h2>
                  <p className="d i shop-line">{p.line[locale]}</p>
                  <p className="meta">
                    {p.kind[locale]} · {p.volumeMl} ml
                  </p>
                  <div className="shop-buy">
                    <span className="price big">{formatPrice(p.price)}</span>
                    <AddButton product={p} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
      <Footer />
    </>
  );
}
