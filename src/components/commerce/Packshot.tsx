import type { Product } from '../../data/products';
import { packshotUrl, type PackshotView } from './packshots';

interface Props {
  product: Product;
  view?: PackshotView;
  className?: string;
  /** Decorative when the name is already written next to it. */
  alt?: string;
  eager?: boolean;
}

/** A still rendered by the WebGL engine itself (see scripts/render-packshots.mjs). */
export function Packshot({
  product,
  view = 'front',
  className = '',
  alt = '',
  eager = false,
}: Props) {
  return (
    <img
      className={`packshot ${className}`}
      src={packshotUrl(product, view)}
      alt={alt}
      width={800}
      height={1000}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      style={{ ['--tint' as string]: product.tint }}
    />
  );
}
