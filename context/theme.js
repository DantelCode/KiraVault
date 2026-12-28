'use client';

import { createContext, useContext, useEffect, useState } from 'react';

export const THEME_KEY = 'kv-theme';
const ThemeContext = createContext({ theme: 'system', setTheme: () => {} });

// "system" removes the attribute so the CSS prefers-color-scheme rules apply.
function apply(theme) {
  const root = document.documentElement;
  if (theme === 'light' || theme === 'dark') root.setAttribute('data-theme', theme);
  else root.removeAttribute('data-theme');
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState('system');

  useEffect(() => {
    let saved = null;
    try {
      saved = localStorage.getItem(THEME_KEY);
    } catch {
      // Keep the system theme if storage is unavailable.
    }
    const initial = saved === 'light' || saved === 'dark' ? saved : 'system';
    apply(initial);
    setThemeState(initial);
  }, []);

  const setTheme = (next) => {
    setThemeState(next);
    apply(next);
    try {
      if (next === 'system') localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, next);
    } catch {}
  };

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
