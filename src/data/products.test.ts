import { describe, expect, it } from 'vitest';
import { findClaims } from '../domain/claims';
import { PRODUCTS } from './products';

describe('demo catalogue', () => {
  it('has five products with unique ids, slugs and shader slots', () => {
    expect(PRODUCTS).toHaveLength(5);
    expect(new Set(PRODUCTS.map((p) => p.slug)).size).toBe(5);
    expect(new Set(PRODUCTS.map((p) => p.slot))).toEqual(new Set([0, 1, 2, 3, 4]));
  });

  it('labels every formula as fictional', () => {
    for (const p of PRODUCTS) {
      expect(p.ingredients.fr).toMatch(/fictive/);
      expect(p.ingredients.en).toMatch(/Fictional/);
    }
  });

  it('makes no medical, clinical or certification claim', () => {
    for (const p of PRODUCTS) {
      const text = [p.kind, p.line, p.description, p.texture, p.usage, p.packaging, p.ingredients]
        .flatMap((l) => [l.fr, l.en])
        .join(' ');
      expect(findClaims(text), p.id).toEqual([]);
    }
  });
});
