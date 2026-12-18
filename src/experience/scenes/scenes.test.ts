import { describe, expect, it } from 'vitest';
import { BY_SLOT, getProduct } from '../../data/products';
import type { SceneCtx, SceneFn } from '../engine';
import { defaultStage, type TypeSpec } from '../stage/stage';
import {
  collection,
  finale,
  horizonFrac,
  matterIndex,
  matterWeights,
  opening,
  productStage,
  reveal,
  ritual,
  ritualLayout,
  texture,
} from './scenes';

const ctx = (pr: number, mobile = false, intro = false): SceneCtx => ({
  pr,
  t: 12,
  mobile,
  aspect: mobile ? 0.46 : 1.6,
  pointer: { x: 0, y: 0, vx: 0, vy: 0 },
  reduced: false,
  intro,
});

/**
 * Where the letters stand, as the type layer computes it, roughly: the
 * wordmark's baseline, or the middle of a title plus half its size.
 */
function lineOf(spec: TypeSpec, mobile: boolean): number {
  if (spec.kind === 'wordmark') {
    const size = mobile ? 0.13 : 0.4 * 0.72 * (spec.scale ?? 1);
    return (spec.y ?? (mobile ? 0.3 : 0.47)) + size * 0.4;
  }
  return spec.y + spec.size * 0.3;
}

describe('opening', () => {
  it('starts on the prototype framing (dropper centred, scale .6 desktop, .42 mobile)', () => {
    const st = defaultStage();
    opening(st, ctx(0, false, true));
    expect(st.bottles[0]).toMatchObject({ x: 0, s: 0.6, a: 1, reveal: 1 });
    expect(st.camP).toEqual([0, 0, 4]);
    expect(st.camF).toBe(2.4);
    // the real Hydra Serum model, during the opening too
    expect(st.glb).toBe(1);
    const m = defaultStage();
    opening(m, ctx(0, true));
    expect(m.bottles[0]?.s).toBe(0.42);
  });
  it('stands the dropper on the water', () => {
    const st = defaultStage();
    opening(st, ctx(0));
    const b = st.bottles[0];
    expect(b && b.y - 0.67 * b.s).toBeCloseTo(st.flY);
    expect(st.glb).toBe(1);
  });
  it('ends looking into clear water, on the matter camera', () => {
    const end = defaultStage();
    opening(end, ctx(1));
    const next = defaultStage();
    texture('fr')(next, ctx(0));
    expect(end.clar).toBe(1);
    expect(end.camP).toEqual(next.camP);
    expect(end.camT).toEqual(next.camT);
    expect(end.bottles[0]?.a).toBe(0);
  });
});

describe('matter', () => {
  it('walks through the four matters with the scroll', () => {
    expect([0, 0.3, 0.55, 0.9].map(matterIndex)).toEqual([0, 1, 2, 3]);
    const st = defaultStage();
    const spec = texture('fr')(st, ctx(0.55));
    expect(spec).toMatchObject({ kind: 'title', text: 'soyeux' });
  });
  it('shows one matter at a time, in the same water, with soft crossings', () => {
    for (const pr of [0.12, 0.37, 0.62, 0.87]) {
      const w = matterWeights(pr);
      expect(Math.max(...w)).toBeCloseTo(1);
      expect(w.filter((v) => v > 0.05)).toHaveLength(1);
    }
    const st = defaultStage();
    texture('fr')(st, ctx(0.5));
    expect(st.clar).toBe(1);
    expect(st.flA).toBe(1);
  });
});

describe('reveal', () => {
  it('shows the product name only after the drop', () => {
    const serum = getProduct('serum');
    expect(reveal('fr', serum)(defaultStage(), ctx(0.5))).toBeNull();
    expect(reveal('fr', serum)(defaultStage(), ctx(1))).toMatchObject({ text: 'Hydra Serum' });
  });
  it('keeps the depth of field away from the title', () => {
    const st = defaultStage();
    reveal('fr', getProduct('serum'))(st, ctx(0.9));
    expect(st.dof).toBe(0);
  });
});

describe('collection', () => {
  it('brings the selected package to the centre, in front', () => {
    const st = defaultStage();
    collection(() => ({ slot: 2, changedAt: 0 }))(st, ctx(0.8));
    expect(st.bottles[2]?.x).toBe(0);
    expect(st.bottles[2]?.z).toBe(0);
    expect(Math.abs(st.bottles[0]?.x ?? 0)).toBeGreaterThan(0);
    expect(st.flA).toBe(1);
  });
});

describe('ritual', () => {
  const steps = [getProduct('cleanser'), getProduct('serum'), getProduct('moisturizer')];
  it('stands the chosen products on the water, in the order of use', () => {
    const st = defaultStage();
    ritual(() => ({ steps, tint: '#B9DCE0' }))(st, ctx(1));
    const xs = steps.map((p) => st.bottles[p.slot]?.x ?? 0);
    expect([...xs].sort((a, b) => a - b)).toEqual(xs);
    for (const p of steps) expect(st.bottles[p.slot]?.a).toBe(1);
    // the others are under the water
    expect(st.bottles[2]?.a).toBe(0);
    expect(st.bottles[4]?.a).toBe(0);
    expect(st.halo).toBe(1);
  });
  it('keeps the products apart on every screen', () => {
    for (const n of [1, 2, 3, 4])
      for (const mobile of [false, true]) {
        const l = ritualLayout(n, mobile);
        // a package is about 0.5 units wide at scale 1: keep at least half a width between two
        for (let i = 1; i < l.length; i++)
          expect((l[i]?.x ?? 0) - (l[i - 1]?.x ?? 0)).toBeGreaterThan(0.75 * (l[i]?.s ?? 1));
      }
  });
  it('has one slot per product', () => {
    expect(BY_SLOT.map((p) => p.slot)).toEqual([0, 1, 2, 3, 4]);
  });
});

describe('each matter is its own picture', () => {
  const at = [0.05, 0.3, 0.55, 0.86];
  const stages = at.map((pr) => {
    const st = defaultStage();
    const spec = texture('fr')(st, ctx(pr));
    return { st, spec };
  });
  it('has its own camera', () => {
    for (let i = 0; i < 4; i++)
      for (let j = i + 1; j < 4; j++) {
        const a = stages[i]?.st;
        const b = stages[j]?.st;
        const d = a && b ? Math.hypot(...a.camP.map((v, k) => v - (b.camP[k] ?? 0))) : 0;
        expect(d).toBeGreaterThan(0.3);
      }
  });
  it('sets its word in its own place', () => {
    const places = stages.map(({ spec }) =>
      spec?.kind === 'title' ? `${spec.x}:${spec.y}:${spec.align ?? 'center'}` : '',
    );
    expect(new Set(places).size).toBe(4);
  });
  it('reflects the word only where the surface is a mirror (water, oil)', () => {
    const refl = stages.map(({ st }) => st.refA);
    expect(refl[0]).toBeGreaterThan(0.9);
    expect(refl[1]).toBeLessThan(0.05);
    expect(refl[2]).toBeGreaterThan(0.3);
    expect(refl[3]).toBeLessThan(0.05);
  });
  it('turns to light ink on the dark oil', () => {
    const ink = stages[2]?.st.wInk ?? [0, 0, 0];
    expect(ink[0] * 0.3 + ink[1] * 0.59 + ink[2] * 0.11).toBeGreaterThan(0.5);
  });
});

describe('titles on the water', () => {
  // [name, scene, progress, reflected?]: the reflection is editorial, not systematic
  const cases: [string, SceneFn, number, boolean][] = [
    ['hero', opening, 0, true],
    ['water', texture('fr'), 0.05, true],
    ['oil', texture('fr'), 0.55, true],
    ['milk', texture('fr'), 0.3, false],
    ['balm', texture('fr'), 0.86, false],
    ['reveal', reveal('fr', getProduct('serum')), 1, true],
    ['collection', collection(() => ({ slot: 0, changedAt: -10 })), 0.6, false],
    ['collection glow', collection(() => ({ slot: 2, changedAt: -10 })), 0.6, false],
    ['finale', finale, 0.9, false],
    ['product', productStage(getProduct('glow'), () => 0), 0, true],
  ];
  for (const [name, scene, pr, reflected] of cases)
    for (const mobile of [false, true])
      it(`${name} (${mobile ? 'mobile' : 'desktop'}): ${reflected ? 'a reflected title stands below the horizon' : 'no reflection'}`, () => {
        const st = defaultStage();
        const spec = scene(st, ctx(pr, mobile));
        expect(spec).not.toBeNull();
        if (!reflected) {
          expect(st.refA).toBeLessThan(0.05);
          return;
        }
        expect(st.refA).toBeGreaterThan(0.3);
        if (spec) expect(lineOf(spec, mobile)).toBeGreaterThan(horizonFrac(st) + 0.03);
      });
});
