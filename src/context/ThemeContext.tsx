import React, { createContext, useContext, useEffect } from 'react';
import type { ColorMode, ThemeId } from '../types';

interface ThemeContextValue {
  theme: ThemeId;
  colorMode: ColorMode;
  applyTheme: (theme: ThemeId, mode?: ColorMode) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'lavender-dream',
  colorMode: 'light',
  applyTheme: () => {},
});

export function ThemeProvider({
  theme,
  colorMode,
  onChange,
  children,
}: {
  theme: ThemeId;
  colorMode: ColorMode;
  onChange: (theme: ThemeId, mode: ColorMode) => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-mode', colorMode);
  }, [theme, colorMode]);

  const applyTheme = (nextTheme: ThemeId, nextMode?: ColorMode) => {
    onChange(nextTheme, nextMode ?? colorMode);
  };

  return (
    <ThemeContext.Provider value={{ theme, colorMode, applyTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
