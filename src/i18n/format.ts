import { INTL_LOCALE, type Locale } from './locales';

const priceFormatters = new Map<Locale, Intl.NumberFormat>();

export function formatPrice(cents: number, locale: Locale): string {
  let formatter = priceFormatters.get(locale);
  if (!formatter) {
    formatter = new Intl.NumberFormat(INTL_LOCALE[locale], {
      style: 'currency',
      currency: 'EUR',
      trailingZeroDisplay: 'stripIfInteger',
    });
    priceFormatters.set(locale, formatter);
  }
  return formatter.format(cents / 100);
}
