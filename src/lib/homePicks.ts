import type { HerbLite } from './types';
import { rankHerbs } from './matcher';

export interface PreviewHerb extends Pick<HerbLite, 'id' | 'benefits' | 'primaryBenefits' | 'popularity'> {
  name: string;
  scientific: string;
  href: string;
  image?: string;
}

const spotlight = ['chamomile', 'peppermint', 'lavender', 'ginger', 'hibiscus', 'linden'];

export function homePicks(herbs: PreviewHerb[], benefits: string[]) {
  if (benefits.length) return rankHerbs(herbs, benefits, 6).map(match => match.herb);
  return spotlight.flatMap(id => herbs.filter(herb => herb.id === id));
}

const order = [
  'sleep', 'digestion', 'stress', 'energy', 'focus', 'mood',
  'cold', 'immunity', 'headache', 'cramps', 'detox', 'refresh',
];

function position(id: string) {
  const index = order.indexOf(id);
  return index < 0 ? order.length : index;
}

export function orderNeeds<T extends { id: string }>(needs: readonly T[]) {
  return needs.toSorted((a, b) => position(a.id) - position(b.id));
}
