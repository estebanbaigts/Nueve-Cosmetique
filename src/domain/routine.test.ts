import { describe, expect, it } from 'vitest';
import { GOALS, routineSteps, routineTotal } from './routine';

describe('routine', () => {
  const daily = GOALS.find((g) => g.id === 'daily');

  it('orders products by application', () => {
    expect(daily).toBeDefined();
    if (!daily) return;
    expect(routineSteps(daily, new Set()).map((p) => p.id)).toEqual([
      'cleanser',
      'serum',
      'moisturizer',
      'recovery',
    ]);
  });

  it('removes products and updates the total', () => {
    if (!daily) return;
    const steps = routineSteps(daily, new Set(['serum']));
    expect(steps.map((p) => p.id)).toEqual(['cleanser', 'moisturizer', 'recovery']);
    expect(routineTotal(steps)).toBe(2900 + 4200 + 5200);
  });
});
