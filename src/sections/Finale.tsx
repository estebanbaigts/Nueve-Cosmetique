import { useRef } from 'react';
import { Link } from 'react-router';
import { Wordmark } from '../components/layout/Wordmark';
import { useExperience } from '../experience/context';
import { finale } from '../experience/scenes/scenes';
import { useScene } from '../experience/useScene';
import { useProgress } from '../hooks/useProgress';
import { useI18n } from '../i18n/context';
import { cart } from '../store/cart';

/** Conclusion: the range rises from the water, NUVÉ stands on it again, three ways on. */
export function Finale() {
  const { t, href } = useI18n();
  const { glOk } = useExperience();
  const ref = useRef<HTMLElement>(null);
  useScene(ref, finale);
  useProgress(ref);

  return (
    <section ref={ref} className="finale" aria-labelledby="finale-title">
      <div className="stick">
        <h2 id="finale-title" className="sr">
          {t.meta.siteName} — {t.meta.signature}
        </h2>
        {glOk === false ? <Wordmark className="wm-fallback small" /> : null}
        <div className="finale-copy">
          <div className="finale-foot">
            <p className="d i finale-sig" aria-hidden="true">
              {t.meta.signature}
            </p>
            <div className="row finale-cta">
              <Link className="btn" to={href('/shop')}>
                {t.finale.shop}
              </Link>
              <a className="btn line" href="#rituel">
                {t.finale.ritual}
              </a>
              <button type="button" className="textlink" onClick={() => cart.setOpen(true)}>
                {t.finale.cart}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
