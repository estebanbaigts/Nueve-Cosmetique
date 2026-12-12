import type { CartLine } from './cart';
import { total } from './cart';

export const ORDER_KEY = 'nuve.lastOrder.v1';

export interface DemoOrder {
  reference: string;
  lines: CartLine[];
  total: number;
  name: string;
  createdAt: string;
}

export interface CheckoutFields {
  name: string;
  email: string;
  address: string;
  city: string;
  zip: string;
}

export type FieldErrors = Partial<Record<keyof CheckoutFields, 'required' | 'email'>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Validation of the demo form. No payment field exists. */
export function validateCheckout(f: CheckoutFields): FieldErrors {
  const errors: FieldErrors = {};
  (Object.keys(f) as (keyof CheckoutFields)[]).forEach((k) => {
    if (!f[k].trim()) errors[k] = 'required';
  });
  if (!errors.email && !EMAIL.test(f.email.trim())) errors.email = 'email';
  return errors;
}

/** A readable demo reference, e.g. NUVE-DEMO-7K3Q. */
export function demoReference(random: () => number = Math.random): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) code += alphabet[Math.floor(random() * alphabet.length)] ?? 'X';
  return `NUVE-DEMO-${code}`;
}

export function createOrder(lines: readonly CartLine[], name: string, now = new Date()): DemoOrder {
  return {
    reference: demoReference(),
    lines: lines.map((l) => ({ ...l })),
    total: total(lines),
    name: name.trim(),
    createdAt: now.toISOString(),
  };
}
