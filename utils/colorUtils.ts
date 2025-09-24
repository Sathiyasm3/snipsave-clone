// Color utility functions for theme customization

export interface ColorHSL {
  h: number;
  s: number;
  l: number;
}

export interface ColorRGB {
  r: number;
  g: number;
  b: number;
}

/**
 * Convert hex color to RGB
 */
export function hexToRgb(hex: string): ColorRGB {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : { r: 0, g: 0, b: 0 };
}

/**
 * Convert RGB to hex
 */
export function rgbToHex(r: number, g: number, b: number): string {
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

/**
 * Convert RGB to HSL
 */
export function rgbToHsl(r: number, g: number, b: number): ColorHSL {
  r /= 255;
  g /= 255;
  b /= 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

/**
 * Convert HSL to RGB
 */
export function hslToRgb(h: number, s: number, l: number): ColorRGB {
  h /= 360;
  s /= 100;
  l /= 100;

  const hue2rgb = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1/6) return p + (q - p) * 6 * t;
    if (t < 1/2) return q;
    if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
    return p;
  };

  let r: number, g: number, b: number;

  if (s === 0) {
    r = g = b = l; // achromatic
  } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1/3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1/3);
  }

  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255),
  };
}

/**
 * Convert HSL to hex
 */
export function hslToHex(h: number, s: number, l: number): string {
  const { r, g, b } = hslToRgb(h, s, l);
  return rgbToHex(r, g, b);
}

/**
 * Convert hex to HSL
 */
export function hexToHsl(hex: string): ColorHSL {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHsl(r, g, b);
}

/**
 * Lighten a hex color by a percentage
 */
export function lightenColor(hex: string, percent: number): string {
  const { h, s, l } = hexToHsl(hex);
  const newL = Math.min(100, l + percent);
  return hslToHex(h, s, newL);
}

/**
 * Darken a hex color by a percentage
 */
export function darkenColor(hex: string, percent: number): string {
  const { h, s, l } = hexToHsl(hex);
  const newL = Math.max(0, l - percent);
  return hslToHex(h, s, newL);
}

/**
 * Get complementary color
 */
export function getComplementaryColor(hex: string): string {
  const { h, s, l } = hexToHsl(hex);
  const compH = (h + 180) % 360;
  return hslToHex(compH, s, l);
}

/**
 * Get triadic colors
 */
export function getTriadicColors(hex: string): [string, string] {
  const { h, s, l } = hexToHsl(hex);
  const color1 = hslToHex((h + 120) % 360, s, l);
  const color2 = hslToHex((h + 240) % 360, s, l);
  return [color1, color2];
}

/**
 * Get analogous colors
 */
export function getAnalogousColors(hex: string): [string, string] {
  const { h, s, l } = hexToHsl(hex);
  const color1 = hslToHex((h + 30) % 360, s, l);
  const color2 = hslToHex((h - 30 + 360) % 360, s, l);
  return [color1, color2];
}

/**
 * Check if a color is considered "dark" (luminance < 0.5)
 */
export function isColorDark(hex: string): boolean {
  const { r, g, b } = hexToRgb(hex);
  // Calculate relative luminance
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.5;
}

/**
 * Get contrasting text color (black or white) for a background color
 */
export function getContrastTextColor(hex: string): string {
  return isColorDark(hex) ? '#ffffff' : '#000000';
}

/**
 * Generate a readable color palette from a base color
 */
export function generateColorPalette(baseColor: string) {
  const { h, s, l } = hexToHsl(baseColor);
  
  return {
    50: hslToHex(h, Math.max(10, s - 40), Math.min(98, l + 40)),
    100: hslToHex(h, Math.max(10, s - 30), Math.min(95, l + 35)),
    200: hslToHex(h, Math.max(15, s - 20), Math.min(90, l + 25)),
    300: hslToHex(h, Math.max(20, s - 10), Math.min(80, l + 15)),
    400: hslToHex(h, Math.max(25, s - 5), Math.min(70, l + 5)),
    500: baseColor, // Base color
    600: hslToHex(h, Math.min(100, s + 5), Math.max(30, l - 5)),
    700: hslToHex(h, Math.min(100, s + 10), Math.max(25, l - 15)),
    800: hslToHex(h, Math.min(100, s + 15), Math.max(20, l - 25)),
    900: hslToHex(h, Math.min(100, s + 20), Math.max(15, l - 35)),
    950: hslToHex(h, Math.min(100, s + 25), Math.max(10, l - 45)),
  };
}

/**
 * Validate if a string is a valid hex color
 */
export function isValidHexColor(hex: string): boolean {
  return /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(hex);
}

/**
 * Generate random hex color
 */
export function generateRandomColor(): string {
  const letters = '0123456789ABCDEF';
  let color = '#';
  for (let i = 0; i < 6; i++) {
    color += letters[Math.floor(Math.random() * 16)];
  }
  return color;
}