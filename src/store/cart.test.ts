import { describe, expect, it } from 'vitest';
import { CART_KEY, createCartStore } from './cart';

function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, v),
  };
}

describe('cart store', () => {
  it('persists lines and restores them in a new store', () => {
    const storage = memoryStorage();
    const a = createCartStore(storage);
    a.add('serum');
    a.add('glow', 2);
    a.setQty('serum', 3);
    const b = createCartStore(storage);
    expect(b.get().lines).toEqual([
      { id: 'serum', qty: 3 },
      { id: 'glow', qty: 2 },
    ]);
  });

  it('ignores corrupted storage', () => {
    const storage = memoryStorage();
    storage.setItem(CART_KEY, '{oops');
    expect(createCartStore(storage).get().lines).toEqual([]);
  });

  it('notifies subscribers and clears', () => {
    const store = createCartStore(memoryStorage());
    let calls = 0;
    store.subscribe(() => calls++);
    store.addMany(['cleanser', 'serum']);
    store.remove('cleanser');
    store.clear();
    expect(calls).toBe(3);
    expect(store.get().lines).toEqual([]);
  });
});
