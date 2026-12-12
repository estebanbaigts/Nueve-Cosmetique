import { useMemo, useRef, useState, type PointerEvent } from 'react';
import { Link, useParams } from 'react-router';
import { AddButton } from '../components/commerce/AddButton';
import { Packshot } from '../components/commerce/Packshot';
import type { PackshotView } from '../components/commerce/packshots';
import { QtyStepper } from '../components/commerce/QtyStepper';
import { Footer } from '../components/layout/Footer';
import { PRODUCT_BY_SLUG, PRODUCTS, type Product } from '../data/products';
import { GOALS } from '../domain/routine';
import { useExperience } from '../experience/context';
import { Orbit } from '../experience/orbit';
import { calm, packshot, productStage } from '../experience/scenes/scenes';
import { useScene } from '../experience/useScene';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useI18n } from '../i18n/context';
import { NotFoundPage } from './NotFoundPage';

const VIEWS: PackshotView[] = ['front', 'macro', 'light'];

export function ProductPage() {
  const { slug = '' } = useParams();
  const product = PRODUCT_BY_SLUG.get(slug);
  if (!product) return <NotFoundPage />;
  return <ProductView key={product.id} product={product} />;
}

function ProductView({ product }: { product: Product }) {
  const { t, locale, href, formatPrice } = useI18n();
  const { glOk, reduced } = useExperience();
  const ref = useRef<HTMLElement>(null);
  const [qty, setQty] = useState(1);
  const [view, setView] = useState<PackshotView | null>(null);
  const [orbit] = useState(() => new Orbit());
  useDocumentTitle(product.name);

  const scene = useMemo(
    () => (view ? packshot(product, view) : productStage(product, () => orbit.angle)),
    [product, view, orbit],
  );
  useScene(ref, scene, true);
  // below the stage, the details sit on milk: the picture calms down with them
  const details = useRef<HTMLElement>(null);
  useScene(details, calm);

  const related = GOALS.filter((g) => g.products.includes(product.id))
    .flatMap((g) => g.products)
    .filter((id, i, all) => id !== product.id && all.indexOf(id) === i)
    .map((id) => PRODUCTS.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .slice(0, 3);

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    setView(null);
    orbit.start(e.clientX);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    orbit.move(e.clientX, window.innerWidth);
  };
  const onUp = () => {
    orbit.end();
  };

  return (
    <>
      <main ref={ref} id="main" className="page product">
        <section className="product-stage" aria-labelledby="product-title">
          {glOk ? (
            <div
              className="orbit-zone"
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              aria-hidden="true"
              data-reduced={reduced}
            >
              <span className="meta orbit-hint">{t.product.orbit}</span>
            </div>
          ) : (
            <Packshot product={product} className="product-fallback" eager alt={product.name} />
          )}
          <div className="product-info">
            <Link className="textlink back" to={href('/shop')}>
              ← {t.product.back}
            </Link>
            <p className="meta">
              {product.kind[locale]} · {product.volumeMl} ml
            </p>
            <h1 id="product-title" className={`d ${glOk ? 'sr' : ''}`}>
              {product.name}
            </h1>
            <p className="d i product-line">{product.line[locale]}</p>
            <p className="product-desc">{product.description[locale]}</p>
            <div className="product-buy">
              <span className="price big">{formatPrice(product.price * qty)}</span>
              <QtyStepper value={qty} onChange={setQty} label={t.product.quantity} />
              <AddButton product={product} qty={qty} />
            </div>
            <p className="meta">{t.product.shipping}</p>
            <div className="views" role="group" aria-label={t.product.viewLabel}>
              {VIEWS.map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={view === v}
                  onClick={() => setView(view === v ? null : v)}
                >
                  <Packshot product={product} view={v} className="view-thumb" />
                  <span>{t.product.views[v]}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section ref={details} className="product-details" aria-label={product.name}>
          <dl>
            <div>
              <dt>{t.product.texture}</dt>
              <dd>{product.texture[locale]}</dd>
            </div>
            <div>
              <dt>{t.product.usage}</dt>
              <dd>{product.usage[locale]}</dd>
            </div>
            <div>
              <dt>{t.product.moment}</dt>
              <dd>{product.moments.map((m) => t.product.moments[m]).join(' & ')}</dd>
            </div>
            <div>
              <dt>{t.product.step}</dt>
              <dd>{t.product.steps[product.step]}</dd>
            </div>
            <div>
              <dt>{t.product.packaging}</dt>
              <dd>{product.packaging[locale]}</dd>
            </div>
            <div>
              <dt>{t.product.ingredients}</dt>
              <dd>{product.ingredients[locale]}</dd>
            </div>
          </dl>
          {related.length ? (
            <div className="related">
              <h2 className="d">{t.product.related}</h2>
              <ul>
                {related.map((p) => (
                  <li key={p.id}>
                    <Link to={href(`/shop/${p.slug}`)}>
                      <Packshot product={p} />
                      <span className="d">{p.name}</span>
                      <span className="price">{formatPrice(p.price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      </main>
      <Footer />
    </>
  );
}
