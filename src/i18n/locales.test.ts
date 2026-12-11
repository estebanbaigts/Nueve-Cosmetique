import { describe, expect, it } from 'vitest';
import { isLocale, resolvePreferredLocale, switchLocaleInPath } from './locales';

describe('isLocale', () => {
  it('accepts supported locales only', () => {
    expect(isLocale('fr')).toBe(true);
    expect(isLocale('en')).toBe(true);
    expect(isLocale('de')).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });
});

describe('resolvePreferredLocale', () => {
  it('prefers a valid stored choice over browser languages', () => {
    expect(resolvePreferredLocale('en', ['fr-FR'])).toBe('en');
  });

  it('ignores an invalid stored value', () => {
    expect(resolvePreferredLocale('xx', ['en-US'])).toBe('en');
  });

  it('uses the first supported browser language', () => {
    expect(resolvePreferredLocale(null, ['de-DE', 'en-GB', 'fr-FR'])).toBe('en');
  });

  it('falls back to French', () => {
    expect(resolvePreferredLocale(null, ['ja-JP'])).toBe('fr');
    expect(resolvePreferredLocale(null, [])).toBe('fr');
  });
});

describe('switchLocaleInPath', () => {
  it('replaces the locale segment and keeps the rest of the path', () => {
    expect(switchLocaleInPath('/fr/shop/serums', 'en')).toBe('/en/shop/serums');
  });

  it('handles the locale root and trailing slashes', () => {
    expect(switchLocaleInPath('/en', 'fr')).toBe('/fr');
    expect(switchLocaleInPath('/en/', 'fr')).toBe('/fr');
  });

  it('prefixes a path that has no locale', () => {
    expect(switchLocaleInPath('/shop', 'fr')).toBe('/fr/shop');
  });
});
