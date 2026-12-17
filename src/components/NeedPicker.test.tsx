import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { localizedPath } from '~/i18n/routes';
import NeedPicker from './NeedPicker';

afterEach(cleanup);

it('keeps selected needs visible when collapsed and restores the spotlight on clear', () => {
  const search = localizedPath('en', 'search');
  const needs = ['Rest', 'Focus', 'Mood', 'Cold', 'Energy', 'Digestion', 'Stress'].map(name => ({
    id: name.toLowerCase(), name, benefit: name === 'Rest' ? 'sleep' : name.toLowerCase(),
  }));
  const herbs = ['chamomile', 'valerian'].map(id => ({
    id, name: id, scientific: '', href: localizedPath('en', 'herbs', id),
    benefits: id === 'valerian' ? ['sleep'] : ['stress'], primaryBenefits: [], popularity: 50,
  }));
  render(<NeedPicker needs={needs} herbs={herbs} searchHref={search}
    discoverHref={localizedPath('en', 'discover')}
    labels={{ choose: 'Choose', more: 'More', less: 'Less', reset: 'Clear', submit: 'Find',
      submitMany: 'Find ({count})', picks: 'Featured', recommendations: 'Results', all: 'All' }} />);
  const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
  expect(screen.queryByRole('button', { name: 'Stress' })).toBeNull();
  click('Rest');
  expect(screen.getByRole('link', { name: 'valerian' }).getAttribute('href')).toBe(herbs[1].href);
  expect(screen.queryByRole('link', { name: 'chamomile' })).toBeNull();
  click('More');
  click('Stress');
  click('Less');
  expect(screen.getByRole('button', { name: 'Stress', pressed: true })).toBeDefined();
  expect(screen.getByRole('link', { name: 'Find (2)' }).getAttribute('href')).toBe(search + '?need=rest&need=stress');
  click('Stress');
  expect(screen.getByRole('link', { name: 'Find' }).getAttribute('href')).toBe(search + '?need=rest');
  click('Clear');
  expect(screen.queryByRole('button', { pressed: true })).toBeNull();
  expect(screen.getByRole('link', { name: 'chamomile' })).toBeDefined();
});
