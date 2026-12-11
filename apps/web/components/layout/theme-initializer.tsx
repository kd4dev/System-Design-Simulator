'use client';
import { useEffect } from 'react';
import { useThemeStore } from '../../stores/theme-store';

export function ThemeInitializer() {
  const initTheme = useThemeStore((s) => s.initTheme);

  useEffect(() => {
    initTheme();

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      const current = useThemeStore.getState().theme;
      if (current === 'system') {
        initTheme();
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [initTheme]);

  return null;
}
