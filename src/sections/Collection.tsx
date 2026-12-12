import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { Link } from 'react-router';
import { AddButton } from '../components/commerce/AddButton';
import { BY_SLOT } from '../data/products';
import { useExperience } from '../experience/context';
import { collection } from '../experience/scenes/scenes';
import { useScene } from '../experience/useScene';
import { useProgress } from '../hooks/useProgress';
import { useI18n } from '../i18n/context';

const COUNT = BY_SLOT.length;

/** 04 · Collection: five bottles on the milk pool, one brought forward at a time. */
export function Collection() {
  const { t, locale, href, formatPrice } = useI18n();
  const { engine } = useExperience();
  const ref = useRef<HTMLElement>(null);
  const [sel, setSel] = useState({ slot: 0, changedAt: -10 });
  const slot = sel.slot;
  const swipe = useRef<{ x: number; id: number } | null>(null);

  const select = useCallback(
    (next: number) => {
      const s = (next + COUNT) % COUNT;
      setSel({ slot: s, changedAt: engine?.now ?? 0 });
    },
    [engine],
  );

  const scene = useMemo(() => collection(() => sel), [sel]);
  useScene(ref, scene);
  useProgress(ref);

  const product = BY_SLOT[slot] ?? BY_SLOT[0];
  if (!product) return null;

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') select(slot + 1);
    else if (e.key === 'ArrowLeft') select(slot - 1);
    else return;
    e.preventDefault();
  };
  const onDown = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') swipe.current = { x: e.clientX, id: e.pointerId };
  };
  const onUp = (e: PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 50) select(slot + (dx < 0 ? 1 : -1));
  };

  return (
    <section ref={ref} id="collection" className="collection" aria-labelledby="collection-title">
      <div
        className="stick"
        onKeyDown={onKey}
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={() => (swipe.current = null)}
      >
        <p className="eyebrow chapter">
          <b>04</b> {t.collection.chapter}
        </p>
        <h2 id="collection-title" className="sr">
          {t.collection.title}
        </h2>
        <ol className="col-menu" aria-label={t.collection.label}>
          {BY_SLOT.map((p, i) => (
            <li key={p.id}>
              <button
                type="button"
                className="d"
                aria-current={i === slot ? 'true' : undefined}
                onClick={() => select(i)}
              >
                <small>{String(i + 1).padStart(2, '0')}</small> {p.name}
              </button>
            </li>
          ))}
        </ol>
        <div className="col-info" aria-live="polite">
          <p className="meta col-pos">{t.collection.position(slot + 1, COUNT)}</p>
          <p className="col-kind">
            {product.kind[locale]} · {product.volumeMl} ml
          </p>
          <p className="col-line d i">{product.line[locale]}</p>
          <div className="col-act">
            <span className="price big">{formatPrice(product.price)}</span>
            <AddButton product={product} />
          </div>
          <Link className="textlink" to={href(`/shop/${product.slug}`)}>
            {t.collection.view} — <span className="sr">{product.name}</span>
            <span aria-hidden="true">{product.name}</span>
          </Link>
        </div>
        <div className="col-arrows">
          <button type="button" aria-label={t.collection.prev} onClick={() => select(slot - 1)}>
            ←
          </button>
          <button type="button" aria-label={t.collection.next} onClick={() => select(slot + 1)}>
            →
          </button>
        </div>
      </div>
    </section>
  );
}
