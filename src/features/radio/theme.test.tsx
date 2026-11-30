import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ThemeProvider, applyTheme, readStoredTheme, resolveInitialTheme, useTheme, THEME_STORAGE_KEY } from './theme';

function Probe() {
  const { theme, toggleTheme } = useTheme();
  return <button onClick={toggleTheme}>theme is {theme}</button>;
}

afterEach(() => {
  cleanup();
  document.documentElement.classList.remove('dark');
  delete document.documentElement.dataset.theme;
  window.localStorage.removeItem(THEME_STORAGE_KEY);
});

describe('Light and dark choice', () => {
  it('accepts only a real saved theme', () => {
    const store = new Map<string, string>([[THEME_STORAGE_KEY, 'dark']]);
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
    expect(readStoredTheme(storage)).toBe('dark');
    store.set(THEME_STORAGE_KEY, 'neon');
    expect(readStoredTheme(storage)).toBeNull();
    expect(readStoredTheme(null)).toBeNull();
  });

  it('lets the saved choice win, then the operating system, then light', () => {
    expect(resolveInitialTheme('light', true)).toBe('light');
    expect(resolveInitialTheme(null, true)).toBe('dark');
    expect(resolveInitialTheme(null, false)).toBe('light');
  });

  it('marks the document with the chosen palette', () => {
    applyTheme(document.documentElement, 'dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.dataset.theme).toBe('dark');
    applyTheme(document.documentElement, 'light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('flips the palette and remembers the choice when the switch is used', () => {
    render(<ThemeProvider><Probe /></ThemeProvider>);
    fireEvent.click(screen.getByRole('button'));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    fireEvent.click(screen.getByRole('button'));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('starts from the mark the pre-paint script leaves, so the palette never flashes', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    applyTheme(document.documentElement, 'dark'); // what the bootstrap script does before React runs
    render(<ThemeProvider><Probe /></ThemeProvider>);
    expect(screen.getByRole('button').textContent).toBe('theme is dark');
  });
});
