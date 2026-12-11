import { describe, expect, it } from 'vitest';
import { formatPrice } from './format';

const normalizeSpaces = (value: string) => value.replace(/\s/g, ' ');

describe('formatPrice', () => {
  it('formats whole euros without decimals', () => {
    expect(normalizeSpaces(formatPrice(5400, 'fr'))).toBe('54 €');
    expect(formatPrice(5400, 'en')).toBe('€54');
  });

  it('keeps cents when present', () => {
    expect(normalizeSpaces(formatPrice(490, 'fr'))).toBe('4,90 €');
    expect(formatPrice(490, 'en')).toBe('€4.90');
  });

  it('groups thousands per locale', () => {
    expect(normalizeSpaces(formatPrice(123400, 'fr'))).toBe('1 234 €');
    expect(formatPrice(123400, 'en')).toBe('€1,234');
  });
});
