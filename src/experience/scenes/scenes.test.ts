import { describe, expect, it } from 'vitest';
import { BY_SLOT, getProduct } from '../../data/products';
import type { SceneCtx } from '../engine';
import { defaultStage } from '../stage/stage';
import { collection, matterIndex, opening, reveal, ritual, strataHeight, texture } from './scenes';

const ctx = (pr: number, mobile = false): SceneCtx => ({
  pr,
  t: 12,
  mobile,
  aspect: 1.6,
  pointer: { x: 0, y: 0, vx: 0, vy: 0 },
  reduced: false,
});

describe('opening', () => {
  it('starts on the prototype framing (dropper centred, scale .6 desktop, .42 mobile)', () => {
    const st = defaultStage();
    opening(st, ctx(0));
    expect(st.bottles[0]).toMatchObject({ x: 0, s: 0.6, a: 1, reveal: 1 });
    expect(st.camP).toEqual([0, 0, 4]);
    expect(st.camF).toBe(2.4);
    expect(st.flA).toBe(0);
    const m = defaultStage();
    opening(m, ctx(0, true));
    expect(m.bottles[0]?.s).toBe(0.42);
  });
  it('hands over to the water matter at the end', () => {
    const st = defaultStage();
    opening(st, ctx(1));
    expect(st.texMix).toBe(1);
    expect(st.bottles[0]?.a).toBe(0);
  });
});

describe('matter', () => {
  it('walks through the four matters with the scroll', () => {
    expect([0, 0.3, 0.55, 0.9].map(matterIndex)).toEqual([0, 1, 2, 3]);
    const st = defaultStage();
    const spec = texture('fr')(st, ctx(0.55));
    expect(spec).toMatchObject({ kind: 'title', text: 'soyeux' });
    expect(st.wInk[0]).toBeGreaterThan(0.9);
  });
});

describe('reveal', () => {
  it('shows the product name only after the drop', () => {
    const serum = getProduct('serum');
    expect(reveal('fr', serum)(defaultStage(), ctx(0.5))).toBeNull();
    expect(reveal('fr', serum)(defaultStage(), ctx(1))).toMatchObject({ text: 'Hydra Serum' });
  });
});

describe('collection', () => {
  it('brings the selected package to the centre, in front', () => {
    const st = defaultStage();
    collection(() => ({ slot: 2, changedAt: 0 }))(st, ctx(0.8));
    expect(st.bottles[2]).toMatchObject({ x: 0, z: -0 });
    expect(Math.abs(st.bottles[0]?.x ?? 0)).toBeGreaterThan(0);
    expect(st.flA).toBe(1);
  });
});

describe('ritual', () => {
  it('stacks one stratum per step and fills the lower half once settled', () => {
    const steps = [getProduct('cleanser'), getProduct('serum'), getProduct('moisturizer')];
    const st = defaultStage();
    ritual(() => ({ steps, tint: '#B9DCE0' }))(st, ctx(1));
    const total = st.sH.reduce((a, b) => a + b, 0);
    expect(total).toBeCloseTo(strataHeight(false));
    expect(st.sH.filter((h) => h > 0)).toHaveLength(3);
    expect(st.sK.slice(0, 3)).toEqual(steps.map((p) => p.matter));
  });
  it('has one slot per product', () => {
    expect(BY_SLOT.map((p) => p.slot)).toEqual([0, 1, 2, 3, 4]);
  });
});
