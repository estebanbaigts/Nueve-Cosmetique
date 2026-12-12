import { describe, expect, it } from 'vitest';
import { PRODUCTS } from '../data/products';
import { filterProducts } from './catalog';

describe('filterProducts', () => {
  it('keeps ritual order by default', () => {
    const list = filterProducts(PRODUCTS, { locale: 'fr' });
    expect(list.map((p) => p.order)).toEqual([...list.map((p) => p.order)].sort((a, b) => a - b));
    expect(list).toHaveLength(PRODUCTS.length);
  });

  it('filters by step and moment', () => {
    expect(filterProducts(PRODUCTS, { locale: 'fr', step: 'cleanse' }).map((p) => p.id)).toEqual([
      'cleanser',
    ]);
    const evening = filterProducts(PRODUCTS, { locale: 'fr', moment: 'evening' });
    expect(evening.every((p) => p.moments.includes('evening'))).toBe(true);
  });

  it('searches without accents or case', () => {
    expect(filterProducts(PRODUCTS, { locale: 'fr', query: 'SERUM' }).map((p) => p.id)).toContain(
      'serum',
    );
    expect(filterProducts(PRODUCTS, { locale: 'fr', query: 'zzz' })).toHaveLength(0);
  });

  it('sorts by price both ways', () => {
    const asc = filterProducts(PRODUCTS, { locale: 'en', sort: 'priceAsc' }).map((p) => p.price);
    expect(asc).toEqual([...asc].sort((a, b) => a - b));
    const desc = filterProducts(PRODUCTS, { locale: 'en', sort: 'priceDesc' }).map((p) => p.price);
    expect(desc).toEqual([...desc].sort((a, b) => b - a));
  });
});
