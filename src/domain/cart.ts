import { PRODUCT_BY_ID, type ProductId } from '../data/products';

/** Demo shipping rule (fictional): free above the threshold. */
export const FREE_SHIPPING_FROM = 6000;
export const SHIPPING_FEE = 490;
export const MAX_QTY = 9;

export interface CartLine {
  id: ProductId;
  qty: number;
}

export function clampQty(qty: number): number {
  if (!Number.isFinite(qty)) return 1;
  return Math.min(MAX_QTY, Math.max(1, Math.round(qty)));
}

export function addLine(lines: readonly CartLine[], id: ProductId, qty = 1): CartLine[] {
  if (!PRODUCT_BY_ID.has(id)) return [...lines];
  const existing = lines.find((l) => l.id === id);
  if (existing) return lines.map((l) => (l.id === id ? { ...l, qty: clampQty(l.qty + qty) } : l));
  return [...lines, { id, qty: clampQty(qty) }];
}

export function setLineQty(lines: readonly CartLine[], id: ProductId, qty: number): CartLine[] {
  if (qty <= 0) return removeLine(lines, id);
  return lines.map((l) => (l.id === id ? { ...l, qty: clampQty(qty) } : l));
}

export function removeLine(lines: readonly CartLine[], id: ProductId): CartLine[] {
  return lines.filter((l) => l.id !== id);
}

export function itemCount(lines: readonly CartLine[]): number {
  return lines.reduce((n, l) => n + l.qty, 0);
}

export function subtotal(lines: readonly CartLine[]): number {
  return lines.reduce((sum, l) => sum + (PRODUCT_BY_ID.get(l.id)?.price ?? 0) * l.qty, 0);
}

export function shipping(lines: readonly CartLine[]): number {
  const s = subtotal(lines);
  return s === 0 || s >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
}

export function total(lines: readonly CartLine[]): number {
  return subtotal(lines) + shipping(lines);
}

/** Rebuilds a cart from untrusted storage: unknown ids dropped, quantities clamped, duplicates merged. */
export function sanitize(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return [];
  let lines: CartLine[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const { id, qty } = item as { id?: unknown; qty?: unknown };
    if (typeof id !== 'string' || !PRODUCT_BY_ID.has(id as ProductId)) continue;
    if (typeof qty !== 'number') continue;
    lines = addLine(lines, id as ProductId, clampQty(qty));
  }
  return lines;
}
