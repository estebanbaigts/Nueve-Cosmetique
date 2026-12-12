/**
 * Words the demo catalogue must never use: medical, clinical or certification
 * claims that a fictional brand cannot support.
 */
export const FORBIDDEN_CLAIMS = [
  'clinique',
  'clinical',
  'cliniquement',
  'clinically',
  'dermatolog',
  'certifi',
  'guérit',
  'cure',
  'heals',
  'traitement médical',
  'medical',
  'médical',
  '100 %',
  '100%',
  'bio',
  'organic',
  'anti-âge',
  'anti-aging',
  'prouvé',
  'proven',
  'testé',
  'tested',
];

export function findClaims(text: string): string[] {
  const lower = text.toLowerCase();
  return FORBIDDEN_CLAIMS.filter((w) =>
    new RegExp(`(^|[^a-zà-ÿ])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i').test(lower),
  );
}
