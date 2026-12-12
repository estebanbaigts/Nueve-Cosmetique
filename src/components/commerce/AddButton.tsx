import { useEffect, useRef, useState } from 'react';
import type { Product } from '../../data/products';
import { useI18n } from '../../i18n/context';
import { cart } from '../../store/cart';

interface Props {
  product: Product;
  qty?: number;
  small?: boolean;
  light?: boolean;
  label?: string;
}

/** Adds to the bag; the label turns into "Added" for a moment and the count drops in. */
export function AddButton({ product, qty = 1, small = false, light = false, label }: Props) {
  const { t } = useI18n();
  const [done, setDone] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      className={`btn ${small ? 'small' : ''} ${light ? 'light' : ''} ${done ? 'is-done' : ''}`}
      onClick={() => {
        cart.add(product.id, qty);
        setDone(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setDone(false), 1600);
      }}
    >
      {done ? t.product.added : (label ?? t.product.add)}
      <span className="sr"> — {product.name}</span>
    </button>
  );
}
