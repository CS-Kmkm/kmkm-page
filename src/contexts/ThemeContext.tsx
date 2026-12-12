'use client';

import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { 
  Theme, 
  ResolvedTheme, 
  ThemeContextType 
} from '@/types';
import {
  themeConfig,
  getSystemPreference,
  storeThemePreference,
  getStoredThemePreference,
  applyCSSVariables,
  createSystemPreferenceListener,
} from '@/lib/theme';

/**
 * Theme Context for managing application-wide theme state
 */
const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

/**
 * Custom hook to access theme context
 * @throws Error if used outside of ThemeProvider
 */
export const useThemeContext = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  
  if (context === undefined) {
    throw new Error('useThemeContext must be used within a ThemeProvider');
  }
  
  return context;
};

/**
 * Props for ThemeProvider component
 */
interface ThemeProviderProps {
  children: React.ReactNode;
  defaultTheme?: Theme;
}

/**
 * ThemeProvider component that manages theme state and provides context
 */
export const ThemeProvider: React.FC<ThemeProviderProps> = ({ 
  children, 
  defaultTheme = themeConfig.defaultTheme 
}) => {
  const [theme, setThemeState] = useState<Theme>(defaultTheme);
  const [systemPreference, setSystemPreference] = useState<ResolvedTheme>('light');
  const [isLoading, setIsLoading] = useState(true);
  const lastAppliedThemeRef = useRef<ResolvedTheme | null>(null);

  const applyThemeToDocument = useCallback((nextResolvedTheme: ResolvedTheme) => {
    if (lastAppliedThemeRef.current === nextResolvedTheme) return;
    lastAppliedThemeRef.current = nextResolvedTheme;
    applyCSSVariables(nextResolvedTheme);
    document.documentElement.classList.toggle('dark', nextResolvedTheme === 'dark');
  }, []);

  // Compute resolved theme based on current theme and system preference
  const resolvedTheme = useMemo(() => {
    if (theme === 'system') {
      return systemPreference;
    }
    return theme as ResolvedTheme;
  }, [theme, systemPreference]);

  /**
   * Initialize theme on component mount and apply DOM updates immediately
   */
  useEffect(() => {
    const initializeTheme = () => {
      let initialTheme: Theme = defaultTheme;
      let systemPref: ResolvedTheme = 'light';
      try {
        systemPref = getSystemPreference();
        setSystemPreference(systemPref);

        const storedTheme = getStoredThemePreference();
        initialTheme = storedTheme ?? defaultTheme;
        setThemeState(initialTheme);
      } catch (error) {
        console.warn('Failed to initialize theme:', error);
        initialTheme = 'light';
        setThemeState('light');
      } finally {
        const initialResolved: ResolvedTheme =
          initialTheme === 'system' ? systemPref : initialTheme;
        applyThemeToDocument(initialResolved);
        setIsLoading(false);
      }
    };

    initializeTheme();
  }, [defaultTheme, applyThemeToDocument]);

  /**
   * Apply CSS variables when resolved theme changes after initialization
   */
  useEffect(() => {
    if (!isLoading) {
      applyThemeToDocument(resolvedTheme);
    }
  }, [resolvedTheme, isLoading, applyThemeToDocument]);

  /**
   * Listen for system preference changes
   */
  useEffect(() => {
    const cleanup = createSystemPreferenceListener((newPreference) => {
      setSystemPreference(newPreference);
      
      // If current theme is 'system', CSS variables will update automatically
      // due to the resolvedTheme dependency in the previous useEffect
    });

    return cleanup;
  }, []);

  /**
   * Set theme and persist to localStorage
   */
  const setTheme = useCallback((newTheme: Theme) => {
    try {
      setThemeState(newTheme);
      storeThemePreference(newTheme);
    } catch (error) {
      console.warn('Failed to set theme:', error);
    }
  }, []);

  /**
   * Toggle between light and dark themes
   */
  const toggleTheme = useCallback(() => {
    const newTheme: Theme = resolvedTheme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
  }, [resolvedTheme, setTheme]);

  /**
   * Context value
   */
  const contextValue = useMemo<ThemeContextType>(() => ({
    theme,
    resolvedTheme,
    setTheme,
    toggleTheme,
    systemPreference,
    isLoading,
  }), [theme, resolvedTheme, setTheme, toggleTheme, systemPreference, isLoading]);

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
};
