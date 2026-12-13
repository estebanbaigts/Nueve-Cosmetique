import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { getProduct, type ProductId } from '../data/products';
import { matterIndex, texture } from '../experience/scenes/scenes';
import { useScene } from '../experience/useScene';
import { useProgress } from '../hooks/useProgress';
import { useI18n } from '../i18n/context';

/**
 * The matters, seen in the water: clear water, milk, oil, balm. The shader draws
 * them and the word standing on the surface; one caption, always in the same place.
 */
export function Matter() {
  const { t, locale, href, formatPrice } = useI18n();
  const ref = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  const scene = useMemo(() => texture(locale), [locale]);
  useScene(ref, scene);
  useProgress(ref, (p) => setIndex(matterIndex(p)));
  const items = t.matter.items;

  return (
    <section ref={ref} id="matiere" className="matter" aria-label={t.matter.label}>
      <div className="stick">
        <ol className="sr">
          {items.map((it) => (
            <li key={it.name}>
              {it.name} — {it.line}
            </li>
          ))}
        </ol>
        {items.map((it, i) => {
          const p = getProduct(it.product as ProductId);
          return (
            <div
              key={it.name}
              className="matter-cap"
              data-on={i === index}
              aria-hidden={i !== index}
            >
              <h2 className="d">{it.name}</h2>
              <p>{it.line}</p>
              <Link
                to={href(`/shop/${p.slug}`)}
                className="textlink"
                tabIndex={i === index ? 0 : -1}
              >
                {p.name} · <span className="price">{formatPrice(p.price)}</span>
              </Link>
            </div>
          );
        })}
        <p className="matter-hint meta" aria-hidden="true">
          {t.matter.hint}
        </p>
      </div>
    </section>
  );
}
