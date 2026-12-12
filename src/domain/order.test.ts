import { describe, expect, it } from 'vitest';
import { createOrder, demoReference, validateCheckout } from './order';

const valid = {
  name: 'Ada',
  email: 'ada@example.com',
  address: '1 rue X',
  city: 'Lyon',
  zip: '69001',
};

describe('validateCheckout', () => {
  it('accepts a complete form', () => {
    expect(validateCheckout(valid)).toEqual({});
  });
  it('flags empty fields and bad email', () => {
    expect(validateCheckout({ ...valid, name: ' ', email: 'nope' })).toEqual({
      name: 'required',
      email: 'email',
    });
  });
});

describe('orders', () => {
  it('builds a demo reference', () => {
    expect(demoReference(() => 0)).toBe('NUVE-DEMO-AAAA');
    expect(demoReference()).toMatch(/^NUVE-DEMO-[A-Z2-9]{4}$/);
  });
  it('copies lines and computes the total with shipping', () => {
    const lines = [{ id: 'serum' as const, qty: 1 }];
    const order = createOrder(lines, ' Ada ');
    expect(order.name).toBe('Ada');
    expect(order.total).toBe(5400 + 490);
    expect(order.lines).not.toBe(lines);
  });
});
