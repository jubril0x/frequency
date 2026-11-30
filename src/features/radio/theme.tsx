import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type Theme = 'light' | 'dark';
export const THEME_STORAGE_KEY = 'frequency-theme';

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

/** The saved choice, and only a real one: anything else means "no preference yet". */
export function readStoredTheme(storage: StorageLike | null | undefined): Theme | null {
  const value = storage?.getItem(THEME_STORAGE_KEY);
  return value === 'light' || value === 'dark' ? value : null;
}

/** The saved choice wins; otherwise the operating system; otherwise light. */
export function resolveInitialTheme(stored: Theme | null, systemPrefersDark: boolean): Theme {
  return stored ?? (systemPrefersDark ? 'dark' : 'light');
}

/** Puts the theme on the document element, where the stylesheet's dark palette hangs. */
export function applyTheme(root: HTMLElement, theme: Theme) {
  root.classList.toggle('dark', theme === 'dark');
  root.dataset.theme = theme;
}

/**
 * Runs before the first paint so the page never flashes the wrong palette. The saved
 * choice wins; with none, the operating system decides.
 */
export const themeBootstrapScript = `(function(){try{var s=localStorage.getItem("${THEME_STORAGE_KEY}");var d=s==="dark"||(s!=="light"&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",!!d);document.documentElement.dataset.theme=d?"dark":"light";}catch(e){}})();`;

function systemPrefersDark() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

interface ThemeValue { theme: Theme; setTheme: (theme: Theme) => void; toggleTheme: () => void }
const ThemeContext = createContext<ThemeValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  // The bootstrap script has already marked the document, so the first client render
  // reads that mark instead of guessing and repainting the whole page.
  const [theme, setThemeState] = useState<Theme>(() => (typeof document === 'undefined' ? 'light' : document.documentElement.classList.contains('dark') ? 'dark' : 'light'));

  useEffect(() => { applyTheme(document.documentElement, theme); }, [theme]);

  // With no saved choice, keep following the operating system as it changes.
  useEffect(() => {
    if (readStoredTheme(typeof window === 'undefined' ? null : window.localStorage) || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event: MediaQueryListEvent) => setThemeState(resolveInitialTheme(null, event.matches));
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    try { window.localStorage.setItem(THEME_STORAGE_KEY, next); } catch { /* private mode: the choice simply will not persist */ }
  }, []);

  const toggleTheme = useCallback(() => setTheme(theme === 'dark' ? 'light' : 'dark'), [setTheme, theme]);

  const value = useMemo(() => ({ theme, setTheme, toggleTheme }), [theme, setTheme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used inside ThemeProvider');
  return value;
}
