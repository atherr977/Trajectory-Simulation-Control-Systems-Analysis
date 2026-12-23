import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Theme = 'light' | 'dark';

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'light',
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      return localStorage.getItem('traj-theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('traj-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

export function chartPalette(theme: Theme) {
  if (theme === 'dark') {
    return {
      primary: '#60a5fa',
      secondary: '#fbbf24',
      teal: '#2dd4bf',
      rose: '#fb7185',
      indigo: '#a5b4fc',
      muted: '#8b949e',
      plotBg: '#10161e',
      grid: '#212b38',
      zeroLine: '#384658',
      axisLine: '#303b4a',
      text: '#cbd5e1',
      tickText: '#8b949e',
      legendBg: 'rgba(21, 27, 35, 0.9)',
      legendBorder: '#303b4a',
      hoverBg: '#1c2430',
      hoverBorder: '#374355',
      hoverText: '#f0f6fc',
      bandFill: 'rgba(45, 212, 191, 0.14)',
      primaryFill: 'rgba(96, 165, 250, 0.10)',
      barFillPrimary: 'rgba(96, 165, 250, 0.65)',
      barFillTeal: 'rgba(45, 212, 191, 0.62)',
    };
  }
  return {
    primary: '#1d4ed8',
    secondary: '#b45309',
    teal: '#0f766e',
    rose: '#be123c',
    indigo: '#4338ca',
    muted: '#64748b',
    plotBg: '#fafbfc',
    grid: '#e6ebf2',
    zeroLine: '#cbd5e1',
    axisLine: '#cbd5e1',
    text: '#334155',
    tickText: '#64748b',
    legendBg: 'rgba(255, 255, 255, 0.92)',
    legendBorder: '#e2e7ee',
    hoverBg: '#ffffff',
    hoverBorder: '#cbd3df',
    hoverText: '#0f172a',
    bandFill: 'rgba(15, 118, 110, 0.10)',
    primaryFill: 'rgba(29, 78, 216, 0.08)',
    barFillPrimary: 'rgba(29, 78, 216, 0.72)',
    barFillTeal: 'rgba(15, 118, 110, 0.72)',
  };
}
