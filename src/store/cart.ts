import { useSyncExternalStore } from 'react';
import type { ProductId } from '../data/products';
import { addLine, removeLine, sanitize, setLineQty, type CartLine } from '../domain/cart';

/** Persisted cart (ids and quantities only; prices always come from the catalogue). */
export const CART_KEY = 'nuve.cart.v1';

export interface CartState {
  lines: CartLine[];
  open: boolean;
}

type Listener = () => void;

function read(storage: Storage | undefined): CartLine[] {
  try {
    const raw = storage?.getItem(CART_KEY);
    return raw ? sanitize(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

export function createCartStore(storage: Storage | undefined) {
  let state: CartState = { lines: read(storage), open: false };
  const listeners = new Set<Listener>();
  const set = (next: Partial<CartState>) => {
    state = { ...state, ...next };
    if (next.lines) {
      try {
        storage?.setItem(CART_KEY, JSON.stringify(state.lines));
      } catch {
        // storage full or unavailable: the cart still works for this visit
      }
    }
    listeners.forEach((l) => l());
  };
  return {
    get: () => state,
    subscribe(listener: Listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    add: (id: ProductId, qty = 1) => set({ lines: addLine(state.lines, id, qty) }),
    addMany: (ids: readonly ProductId[]) =>
      set({ lines: ids.reduce((l, id) => addLine(l, id), state.lines) }),
    setQty: (id: ProductId, qty: number) => set({ lines: setLineQty(state.lines, id, qty) }),
    remove: (id: ProductId) => set({ lines: removeLine(state.lines, id) }),
    clear: () => set({ lines: [] }),
    setOpen: (open: boolean) => set({ open }),
    /** Re-reads storage (another tab changed the cart). */
    reload: () => set({ lines: read(storage) }),
  };
}

function safeStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

export const cart = createCartStore(safeStorage());

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === CART_KEY) cart.reload();
  });
}

export function useCart(): CartState {
  return useSyncExternalStore(cart.subscribe, cart.get, cart.get);
}
