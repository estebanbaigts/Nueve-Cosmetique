import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { AddButton } from '../components/commerce/AddButton';
import { getProduct } from '../data/products';
import { REVEAL_BEATS, reveal } from '../experience/scenes/scenes';
import { useScene } from '../experience/useScene';
import { useProgress } from '../hooks/useProgress';
import { useI18n } from '../i18n/context';

const serum = getProduct('serum');
const BEAT_STARTS = [
  0.06,
  REVEAL_BEATS.macro - 0.12,
  REVEAL_BEATS.light - 0.1,
  REVEAL_BEATS.drop - 0.1,
];

function beatOf(s: number): number {
  let b = -1;
  BEAT_STARTS.forEach((start, i) => {
    if (s >= start) b = i;
  });
  // the beats leave before the name rises: one voice at a time
  return s > REVEAL_BEATS.name - 0.02 ? -1 : b;
}

/** Hydra Serum rises out of the water; the camera studies it; commerce stays readable. */
export function Reveal() {
  const { t, locale, href, formatPrice } = useI18n();
  const ref = useRef<HTMLElement>(null);
  const [beat, setBeat] = useState(-1);
  const [shown, setShown] = useState(false);
  const scene = useMemo(() => reveal(locale, serum), [locale]);
  useScene(ref, scene);
  useProgress(ref, (p) => {
    setBeat(beatOf(p));
    setShown(p > REVEAL_BEATS.name - 0.02);
  });

  return (
    <section ref={ref} className="reveal" aria-labelledby="reveal-title">
      <div className="stick">
        <div className="beats" aria-hidden="true">
          {t.reveal.beats.map((line, i) => (
            <p key={line} className="beat d i" data-on={i === beat}>
              {line}
            </p>
          ))}
        </div>
        <div className="buy-strip" data-on={shown}>
          <div className="buy-id">
            <h2 id="reveal-title" className="d">
              {serum.name}
            </h2>
            <p className="meta">
              {serum.kind[locale]} · {serum.volumeMl} ml · {serum.texture[locale]}
            </p>
          </div>
          <p className="buy-desc">{serum.line[locale]}</p>
          <div className="buy-act">
            <span className="price big">{formatPrice(serum.price)}</span>
            <AddButton product={serum} />
            <Link className="textlink" to={href(`/shop/${serum.slug}`)}>
              {t.collection.view}
            </Link>
          </div>
        </div>
        <ul className="sr">
          {t.reveal.beats.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
