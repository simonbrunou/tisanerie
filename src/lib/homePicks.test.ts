import { describe, expect, it } from 'vitest';
import { homePicks, orderNeeds, type PreviewHerb } from './homePicks';

function preview(id: string, benefits: string[], popularity = 50): PreviewHerb {
  return { id, name: id, href: id, scientific: id, benefits, primaryBenefits: [], popularity };
}

describe('homePicks', () => {
  const herbs = [
    preview('peppermint', ['digestion'], 90),
    preview('chamomile', ['sleep', 'digestion']),
    preview('valerian', ['sleep']),
  ];

  it('starts in spotlight order and skips absent herbs', () => {
    expect(homePicks(herbs, [])).toEqual([herbs[1], herbs[0]]);
  });

  it('ranks matches for all selected benefits and limits the preview to six', () => {
    const more = Array.from({ length: 5 }, (_, i) => preview(String(i), ['sleep'], 10));
    const picks = homePicks([...herbs, ...more], ['sleep', 'digestion']);
    expect(picks).toHaveLength(6);
    expect(picks.slice(0, 3)).toEqual([herbs[1], herbs[0], herbs[2]]);
  });
});

it('shows unlisted needs after the curated choices', () => {
  const needs = [{ id: 'new-need' }, { id: 'stress' }, { id: 'sleep' }];
  expect(orderNeeds(needs).map(need => need.id)).toEqual(['sleep', 'stress', 'new-need']);
});
