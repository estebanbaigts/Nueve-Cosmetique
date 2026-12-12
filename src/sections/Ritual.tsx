import { useMemo, useRef, useState } from 'react';
import { Packshot } from '../components/commerce/Packshot';
import { getProduct, type ProductId } from '../data/products';
import { GOALS, routineSteps, routineTotal, type GoalId } from '../domain/routine';
import { isMobile } from '../experience/engine';
import { ritual, strataHeight } from '../experience/scenes/scenes';
import { useScene } from '../experience/useScene';
import { useProgress } from '../hooks/useProgress';
import { useI18n } from '../i18n/context';
import { cart } from '../store/cart';

/**
 * 05 · Ritual. The chosen products settle as liquid strata (first applied at the
 * bottom); each stratum is also the row of the list that controls it.
 */
export function Ritual() {
  const { t, locale, formatPrice } = useI18n();
  const ref = useRef<HTMLElement>(null);
  const [goalId, setGoalId] = useState<GoalId>('hydration');
  const [removed, setRemoved] = useState<ReadonlySet<ProductId>>(new Set());
  const [added, setAdded] = useState(false);
  const goal = GOALS.find((g) => g.id === goalId) ?? GOALS[0];
  const steps = useMemo(() => (goal ? routineSteps(goal, removed) : []), [goal, removed]);
  const total = routineTotal(steps);
  const tint = goal?.tint ?? '#EFE2CC';
  const scene = useMemo(() => ritual(() => ({ steps, tint })), [steps, tint]);
  useScene(ref, scene);
  useProgress(ref);

  if (!goal) return null;
  const outside = goal.products.filter((id) => removed.has(id));
  const rowH =
    (strataHeight(typeof window !== 'undefined' && isMobile()) * 100) / Math.max(steps.length, 1);

  const choose = (id: GoalId) => {
    setGoalId(id);
    setRemoved(new Set());
    setAdded(false);
  };
  const toggle = (id: ProductId) => {
    setAdded(false);
    setRemoved((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <section ref={ref} id="rituel" className="ritual" aria-labelledby="ritual-title">
      <div className="stick">
        <p className="eyebrow chapter">
          <b>05</b> {t.ritual.chapter}
        </p>
        <div className="ritual-head">
          <h2 id="ritual-title" className="d">
            {t.ritual.title}
          </h2>
          <div className="goals" role="radiogroup" aria-labelledby="ritual-title">
            {GOALS.map((g) => (
              <button
                key={g.id}
                type="button"
                role="radio"
                aria-checked={g.id === goalId}
                className="goal d i"
                onClick={() => choose(g.id)}
              >
                {t.ritual.goals[g.id]}
              </button>
            ))}
          </div>
        </div>

        <div className="ritual-side">
          <p className="meta">{t.ritual.total}</p>
          <p className="price ritual-total" aria-live="polite">
            {formatPrice(total)}
          </p>
          <button
            type="button"
            className="btn"
            disabled={steps.length === 0}
            onClick={() => {
              cart.addMany(steps.map((p) => p.id));
              setAdded(true);
              cart.setOpen(true);
            }}
          >
            {added ? t.ritual.added : t.ritual.addAll}
          </button>
          {outside.length ? (
            <div className="ritual-removed">
              <p className="meta">{t.ritual.removed}</p>
              {outside.map((id) => {
                const name = getProduct(id).name;
                return (
                  <button
                    key={id}
                    type="button"
                    className="textlink"
                    onClick={() => toggle(id)}
                    aria-label={t.ritual.restore(name)}
                  >
                    + {name}
                  </button>
                );
              })}
            </div>
          ) : null}
          <p className="demo-note">{t.ritual.note}</p>
        </div>

        {steps.length === 0 ? <p className="ritual-empty">{t.ritual.empty}</p> : null}
        <ol className="strata-rows" aria-label={t.ritual.order}>
          {steps.map((p, i) => (
            <li key={p.id} style={{ bottom: `${i * rowH}vh`, height: `${rowH}vh` }}>
              <span className="step-n">{String(i + 1).padStart(2, '0')}</span>
              <Packshot product={p} className="step-thumb" />
              <span className="step-name">
                <b className="d">{p.name}</b>
                <small>{p.kind[locale]}</small>
              </span>
              <span className="price">{formatPrice(p.price)}</span>
              <button
                type="button"
                className="step-remove"
                onClick={() => toggle(p.id)}
                aria-label={t.ritual.remove(p.name)}
              >
                ✕
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
