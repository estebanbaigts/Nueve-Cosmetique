import type { Moment, Product, Step } from '../data/products';
import type { Locale } from '../i18n/locales';

export const SORTS = ['ritual', 'priceAsc', 'priceDesc'] as const;
export type SortId = (typeof SORTS)[number];

export interface CatalogQuery {
  step?: Step | null;
  moment?: Moment | null;
  query?: string;
  sort?: SortId;
  locale: Locale;
}

function fold(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** Filters (step, moment, free text on name/kind/texture) and sorts the catalogue. */
export function filterProducts(products: readonly Product[], q: CatalogQuery): Product[] {
  const needle = fold(q.query?.trim() ?? '');
  const out = products.filter((p) => {
    if (q.step && p.step !== q.step) return false;
    if (q.moment && !p.moments.includes(q.moment)) return false;
    if (!needle) return true;
    const hay = fold([p.name, p.kind[q.locale], p.texture[q.locale], p.line[q.locale]].join(' '));
    return needle.split(/\s+/).every((w) => hay.includes(w));
  });
  const sort = q.sort ?? 'ritual';
  return out.sort((a, b) =>
    sort === 'priceAsc'
      ? a.price - b.price
      : sort === 'priceDesc'
        ? b.price - a.price
        : a.order - b.order,
  );
}
