import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { localizedPath } from '~/i18n/routes';
import SearchBox from './SearchBox';

afterEach(cleanup);

it('focuses search with slash outside form fields and shows a matching herb', () => {
  const href = localizedPath('en', 'herbs', 'chamomile');
  render(<>
    <textarea aria-label="Notes" />
    <SearchBox placeholder="Find" items={[{
      id: 'chamomile', title: 'Chamomile', type: 'herb', subtitle: 'Matricaria',
      emoji: '', href, haystack: 'camomille',
    }]} />
  </>);
  const input = screen.getByRole('combobox', { name: 'Find' });
  const notes = screen.getByRole('textbox');
  notes.focus();
  fireEvent.keyDown(notes, { key: '/' });
  expect(document.activeElement).toBe(notes);
  fireEvent.keyDown(document.body, { key: '/' });
  expect(document.activeElement).toBe(input);
  fireEvent.change(input, { target: { value: 'camomille' } });
  expect(screen.getByRole('option').getAttribute('href')).toBe(href);
  fireEvent.keyDown(input, { key: 'Escape' });
  expect(screen.queryByRole('option')).toBeNull();
});
