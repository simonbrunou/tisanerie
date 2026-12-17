import { rankHerbs } from './matcher';

export interface PreviewHerb {
  id: string;
  name: string;
  scientific: string;
  href: string;
  image?: string;
  benefits: string[];
  primaryBenefits: string[];
  popularity: number;
}

const spotlight = ['chamomile', 'peppermint', 'lavender', 'ginger', 'hibiscus', 'linden'];

export function homePicks(herbs: PreviewHerb[], benefits: string[]) {
  if (benefits.length) return rankHerbs(herbs, benefits, 6).map(match => match.herb);
  return spotlight.flatMap(id => herbs.filter(herb => herb.id === id));
}
