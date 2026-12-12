import type { Product } from '../../data/products';

export type PackshotView = 'front' | 'macro' | 'light';

export function packshotUrl(product: Product, view: PackshotView = 'front'): string {
  return `${import.meta.env.BASE_URL}packshots/${product.id}-${view}.webp`;
}
