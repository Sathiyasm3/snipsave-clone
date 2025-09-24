import React, { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'light' | 'dark';

interface CustomColors {
  primary: string;
  secondary: string;
  accent: string;
}

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  customColors: CustomColors | null;
  updateCustomColors: (colors: CustomColors) => void;
  resetColors: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => {
    // Check localStorage first, then system preference
    const savedTheme = localStorage.getItem('theme') as Theme;
    if (savedTheme) {
      return savedTheme;
    }
    
    // Check system preference
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    
    return 'light';
  });

  const [customColors, setCustomColors] = useState<CustomColors | null>(() => {
    const savedColors = localStorage.getItem('customColors');
    return savedColors ? JSON.parse(savedColors) : null;
  });

  const hexToHsl = (hex: string) => {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      h /= 6;
    }

    return `${Math.round(l * 100)}% ${Math.round(s * 100)}% ${Math.round(h * 360)}`;
  };

  const lightenColor = (hex: string, amount: number) => {
    const num = parseInt(hex.replace("#", ""), 16);
    const amt = Math.round(2.55 * amount);
    const R = (num >> 16) + amt;
    const G = (num >> 8 & 0x00FF) + amt;
    const B = (num & 0x0000FF) + amt;
    return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
      (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
      (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
  };

  const applyCustomColors = (colors: CustomColors) => {
    const root = document.documentElement;
    
    // Convert hex to OKLCH-like format for better color consistency
    const primaryHsl = hexToHsl(colors.primary);
    const secondaryHsl = hexToHsl(colors.secondary);
    const accentHsl = hexToHsl(colors.accent);
    
    // Apply primary color variations
    root.style.setProperty('--primary', colors.primary);
    root.style.setProperty('--primary-foreground', '#ffffff');
    
    // Apply secondary colors
    root.style.setProperty('--secondary', colors.secondary);
    root.style.setProperty('--secondary-foreground', colors.primary);
    
    // Apply accent colors
    root.style.setProperty('--accent', colors.accent);
    root.style.setProperty('--accent-foreground', colors.primary);
    
    // Generate complementary colors for muted elements
    root.style.setProperty('--muted', lightenColor(colors.secondary, 5));
    root.style.setProperty('--muted-foreground', lightenColor(colors.primary, 40));
    
    // Update sidebar colors to match the theme
    root.style.setProperty('--sidebar-primary', colors.primary);
    root.style.setProperty('--sidebar-accent', colors.accent);
    
    // For dark mode, adjust colors accordingly
    if (theme === 'dark') {
      root.style.setProperty('--primary', '#ffffff');
      root.style.setProperty('--primary-foreground', colors.primary);
      root.style.setProperty('--secondary', lightenColor(colors.primary, -60));
      root.style.setProperty('--accent', lightenColor(colors.primary, -50));
    }
  };

  const resetCustomColors = () => {
    const root = document.documentElement;
    
    // Remove custom color properties to fall back to CSS defaults
    root.style.removeProperty('--primary');
    root.style.removeProperty('--primary-foreground');
    root.style.removeProperty('--secondary');
    root.style.removeProperty('--secondary-foreground');
    root.style.removeProperty('--accent');
    root.style.removeProperty('--accent-foreground');
    root.style.removeProperty('--muted');
    root.style.removeProperty('--muted-foreground');
    root.style.removeProperty('--sidebar-primary');
    root.style.removeProperty('--sidebar-accent');
  };

  useEffect(() => {
    // Apply theme to document
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    
    // Save to localStorage
    localStorage.setItem('theme', theme);
    
    // Reapply custom colors when theme changes
    if (customColors) {
      applyCustomColors(customColors);
    }
  }, [theme, customColors]);

  useEffect(() => {
    // Apply custom colors on mount if they exist
    if (customColors) {
      applyCustomColors(customColors);
    }
  }, []);

  const toggleTheme = () => {
    setTheme(prevTheme => prevTheme === 'light' ? 'dark' : 'light');
  };

  const updateCustomColors = (colors: CustomColors) => {
    setCustomColors(colors);
    localStorage.setItem('customColors', JSON.stringify(colors));
    applyCustomColors(colors);
  };

  const resetColors = () => {
    setCustomColors(null);
    localStorage.removeItem('customColors');
    resetCustomColors();
  };

  return (
    <ThemeContext.Provider value={{ 
      theme, 
      toggleTheme, 
      customColors, 
      updateCustomColors, 
      resetColors 
    }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}