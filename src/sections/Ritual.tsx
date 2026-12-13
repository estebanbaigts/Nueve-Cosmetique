import { useMemo, useRef, useState } from 'react';
import { getProduct, type ProductId } from '../data/products';
import { GOALS, routineSteps, routineTotal, type GoalId } from '../domain/routine';
import { ritual } from '../experience/scenes/scenes';
import { useScene } from '../experience/useScene';
import { useProgress } from '../hooks/useProgress';
import { useI18n } from '../i18n/context';
import { cart } from '../store/cart';

/**
 * Ritual. The visitor chooses an intention; its products stand on the water in
 * the order of use, and the water around each takes a breath of its tint. A
 * discreet editorial list carries the order, the prices and the controls: take
 * a product out (it sinks back), put it back (it rises), add the whole routine.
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
        <div className="ritual-panel">
          <h2 id="ritual-title" className="ritual-q">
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

          {steps.length === 0 ? <p className="ritual-empty">{t.ritual.empty}</p> : null}
          <ol className="ritual-list" aria-label={t.ritual.order}>
            {steps.map((p) => (
              <li key={p.id}>
                <span className="ritual-name d">{p.name}</span>
                <span className="ritual-kind">{p.kind[locale]}</span>
                <span className="price">{formatPrice(p.price)}</span>
                <button
                  type="button"
                  className="ritual-remove"
                  onClick={() => toggle(p.id)}
                  aria-label={t.ritual.remove(p.name)}
                >
                  {t.ritual.removeShort}
                </button>
              </li>
            ))}
          </ol>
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

          <div className="ritual-foot">
            <p className="ritual-sum">
              <span className="meta">{t.ritual.total}</span>
              <span className="price ritual-total" aria-live="polite">
                {formatPrice(total)}
              </span>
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
          </div>
          <p className="demo-note">{t.ritual.note}</p>
        </div>
      </div>
    </section>
  );
}
