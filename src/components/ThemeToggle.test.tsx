import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { initThemeToggle } from './initThemeToggle';
import ThemeToggle from './ThemeToggle';

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
  document.documentElement.classList.remove('dark');
  localStorage.removeItem('theme');
});

const labels = { light: 'Mode clair', dark: 'Mode sombre' };

it('reflects the initial dark theme and saves each change', () => {
  document.documentElement.classList.add('dark');
  render(<ThemeToggle labels={labels} />);
  initThemeToggle();

  fireEvent.click(screen.getByRole('button', { name: labels.light, pressed: true }));
  expect(document.documentElement.classList.contains('dark')).toBe(false);
  expect(localStorage.getItem('theme')).toBe('light');

  fireEvent.click(screen.getByRole('button', { name: labels.dark, pressed: false }));
  expect(screen.getByRole('button', { name: labels.light, pressed: true })).toBeDefined();
  expect(document.documentElement.classList.contains('dark')).toBe(true);
  expect(localStorage.getItem('theme')).toBe('dark');
});

it('updates the theme and button when storage rejects writes', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Access denied', 'SecurityError');
  });
  render(<ThemeToggle labels={labels} />);
  expect(screen.getByRole('button', { name: labels.dark, pressed: false })).toBeDefined();
  initThemeToggle();

  fireEvent.click(screen.getByRole('button', { name: labels.dark, pressed: false }));
  expect(screen.getByRole('button', { name: labels.light, pressed: true })).toBeDefined();
  expect(document.documentElement.classList.contains('dark')).toBe(true);
});

it('toggles the current class even if it changed after initialization', () => {
  render(<ThemeToggle labels={labels} />);
  initThemeToggle();
  document.documentElement.classList.add('dark');

  fireEvent.click(screen.getByRole('button'));
  expect(document.documentElement.classList.contains('dark')).toBe(false);
  expect(screen.getByRole('button', { name: labels.dark, pressed: false })).toBeDefined();
  expect(localStorage.getItem('theme')).toBe('light');
});
