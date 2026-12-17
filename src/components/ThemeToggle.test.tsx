import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import ThemeToggle from './ThemeToggle';

afterEach(() => {
  cleanup();
  document.documentElement.classList.remove('dark');
  localStorage.removeItem('theme');
});

it('reflects the initial theme and saves the opposite theme on click', () => {
  document.documentElement.classList.add('dark');
  render(<ThemeToggle labels={{ light: 'Light', dark: 'Dark' }} />);
  fireEvent.click(screen.getByRole('button', { name: 'Light', pressed: true }));
  expect(screen.getByRole('button', { name: 'Dark', pressed: false })).toBeDefined();
  expect(document.documentElement.classList.contains('dark')).toBe(false);
  expect(localStorage.getItem('theme')).toBe('light');
});
