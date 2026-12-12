import { PRODUCT_BY_ID, type Product, type ProductId } from '../data/products';

export type GoalId = 'hydration' | 'glow' | 'comfort' | 'daily';

export interface Goal {
  id: GoalId;
  products: ProductId[];
  tint: string;
}

/** Fixed, descriptive compositions. No skin diagnosis is made. */
export const GOALS: readonly Goal[] = [
  { id: 'hydration', products: ['cleanser', 'serum', 'moisturizer'], tint: '#B9DCE0' },
  { id: 'glow', products: ['cleanser', 'glow', 'moisturizer'], tint: '#E2B36A' },
  { id: 'comfort', products: ['cleanser', 'serum', 'recovery'], tint: '#EFC2BC' },
  { id: 'daily', products: ['cleanser', 'serum', 'moisturizer', 'recovery'], tint: '#EFE2CC' },
];

/** Products of a goal in order of application, minus the ones the visitor removed. */
export function routineSteps(goal: Goal, removed: ReadonlySet<ProductId>): Product[] {
  return goal.products
    .map((id) => PRODUCT_BY_ID.get(id))
    .filter((p): p is Product => Boolean(p) && !removed.has((p as Product).id))
    .sort((a, b) => a.order - b.order);
}

export function routineTotal(steps: readonly Product[]): number {
  return steps.reduce((sum, p) => sum + p.price, 0);
}
