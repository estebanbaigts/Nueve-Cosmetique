import { describe, expect, it } from 'vitest';
import {
  addLine,
  itemCount,
  removeLine,
  sanitize,
  setLineQty,
  shipping,
  subtotal,
  total,
  MAX_QTY,
} from './cart';

describe('cart', () => {
  it('adds, merges and counts lines', () => {
    let lines = addLine([], 'serum');
    lines = addLine(lines, 'serum', 2);
    lines = addLine(lines, 'glow');
    expect(lines).toEqual([
      { id: 'serum', qty: 3 },
      { id: 'glow', qty: 1 },
    ]);
    expect(itemCount(lines)).toBe(4);
  });

  it('clamps quantities and removes at zero', () => {
    let lines = addLine([], 'cleanser', 50);
    expect(lines[0]?.qty).toBe(MAX_QTY);
    lines = setLineQty(lines, 'cleanser', 2);
    expect(lines[0]?.qty).toBe(2);
    expect(setLineQty(lines, 'cleanser', 0)).toEqual([]);
    expect(removeLine(lines, 'cleanser')).toEqual([]);
  });

  it('computes totals from catalogue prices with the demo shipping rule', () => {
    const small = addLine([], 'cleanser'); // 29 €
    expect(subtotal(small)).toBe(2900);
    expect(shipping(small)).toBe(490);
    expect(total(small)).toBe(3390);
    const big = addLine(small, 'serum'); // 83 €
    expect(shipping(big)).toBe(0);
    expect(total(big)).toBe(8300);
    expect(shipping([])).toBe(0);
  });

  it('sanitizes untrusted storage', () => {
    expect(sanitize('nope')).toEqual([]);
    expect(
      sanitize([
        { id: 'serum', qty: 2 },
        { id: 'unknown', qty: 1 },
        { id: 'serum', qty: 1 },
        { id: 'glow', qty: 'x' },
        null,
      ]),
    ).toEqual([{ id: 'serum', qty: 3 }]);
  });
});
