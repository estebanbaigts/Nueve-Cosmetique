import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { Wordmark } from '../components/layout/Wordmark';
import { AddButton } from '../components/commerce/AddButton';
import { getProduct } from '../data/products';
import { useExperience } from '../experience/context';
import { opening } from '../experience/scenes/scenes';
import { useScene } from '../experience/useScene';
import { useProgress } from '../hooks/useProgress';
import { useI18n } from '../i18n/context';

const serum = getProduct('serum');

/**
 * The opening (the approved prototype's timeline), the wordmark standing on the
 * water, then the gaze goes into the water. The section is tall; its stage is sticky.
 */
export function Opening() {
  const { t, locale, href, formatPrice } = useI18n();
  const { engine, glOk, intro, setIntro, reduced } = useExperience();
  const ref = useRef<HTMLElement>(null);
  useScene(ref, opening);
  useProgress(ref);

  useEffect(() => {
    if (!engine) return;
    const playing = window.scrollY < 40 && engine.startIntro();
    if (!playing) {
      setIntro('done');
      return;
    }
    setIntro('playing');
    const started = performance.now();
    const skip = () => {
      if (performance.now() - started > 600) engine.skipIntro();
    };
    const opts = { passive: true } as const;
    window.addEventListener('wheel', skip, opts);
    window.addEventListener('touchstart', skip, opts);
    window.addEventListener('keydown', skip);
    return () => {
      window.removeEventListener('wheel', skip);
      window.removeEventListener('touchstart', skip);
      window.removeEventListener('keydown', skip);
    };
  }, [engine, setIntro]);

  useEffect(() => {
    // no opening without WebGL or with reduced motion: show the revealed state at once
    if (glOk === false || reduced) setIntro('done');
  }, [glOk, reduced, setIntro]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('is-intro', intro === 'playing' || intro === 'none');
    return () => root.classList.remove('is-intro');
  }, [intro]);

  return (
    <section ref={ref} className="opening" aria-label={t.meta.siteName}>
      <div className="stick">
        <h1 className="sr">
          {t.meta.siteName} — {t.meta.signature}
        </h1>
        {glOk === false ? <Wordmark className="wm-fallback" /> : null}
        <div className="hero-layer">
          <div className="hero-copy chrome">
            <p className="d i sig">{t.meta.signature}</p>
            <p className="lead">{t.intro.lead}</p>
            <div className="row">
              <a className="btn" href="#collection">
                {t.intro.discover}
              </a>
              <a className="btn line" href="#rituel">
                {t.intro.compose}
              </a>
            </div>
          </div>
          <div className="hero-buy chrome">
            <Link className="d hero-buy-name" to={href(`/shop/${serum.slug}`)}>
              {serum.name}
            </Link>
            <p className="meta">
              {serum.kind[locale]} · {serum.volumeMl} ml
            </p>
            <div className="hero-buy-line">
              <span className="price">{formatPrice(serum.price)}</span>
              <AddButton product={serum} small />
            </div>
          </div>
          <div className="cue chrome fade-out" aria-hidden="true">
            <i />
            {t.intro.scroll}
          </div>
        </div>
        <p className="dive d" aria-hidden="true">
          <span>{t.intro.dive[0]}</span>
          <span className="i">{t.intro.dive[1]}</span>
        </p>
      </div>
      {intro === 'playing' ? (
        <button type="button" className="skip-intro" onClick={() => engine?.skipIntro()}>
          {t.intro.skip}
        </button>
      ) : null}
    </section>
  );
}
