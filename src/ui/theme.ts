import { useCallback, useEffect, useState } from 'react';
import { z } from 'zod';
import { readStored, writeStored } from '../lib/storage';

export const THEMES = ['system', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

const STORAGE_KEY = 'theme';
const themeSchema = z.enum(THEMES);

// "system" follows prefers-color-scheme; light and dark override it through data-theme on <html>.
export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  if (theme === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', theme);
}

export function storedTheme(): Theme {
  return readStored(STORAGE_KEY, themeSchema) ?? 'system';
}

export function useTheme(): [Theme, (theme: Theme) => void] {
  const [theme, setThemeState] = useState<Theme>(storedTheme);
  useEffect(() => {
    applyTheme(theme);
  }, [theme]);
  const setTheme = useCallback((next: Theme) => {
    writeStored(STORAGE_KEY, next);
    setThemeState(next);
  }, []);
  return [theme, setTheme];
}
