import React, { useState } from 'react';
import { Palette, RotateCcw } from 'lucide-react';
import { useTheme } from './ThemeContext';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Label } from './ui/label';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Separator } from './ui/separator';
import { toast } from 'sonner@2.0.3';

interface ColorTheme {
  name: string;
  primary: string;
  secondary: string;
  accent: string;
}

const presetThemes: ColorTheme[] = [
  {
    name: 'Default',
    primary: '#030213',
    secondary: '#f1f5f9',
    accent: '#e9ebef'
  },
  {
    name: 'Ocean Blue',
    primary: '#0369a1',
    secondary: '#dbeafe',
    accent: '#bfdbfe'
  },
  {
    name: 'Forest Green',
    primary: '#16a34a',
    secondary: '#dcfce7',
    accent: '#bbf7d0'
  },
  {
    name: 'Sunset Orange',
    primary: '#ea580c',
    secondary: '#fed7aa',
    accent: '#fdba74'
  },
  {
    name: 'Purple Reign',
    primary: '#9333ea',
    secondary: '#f3e8ff',
    accent: '#ddd6fe'
  },
  {
    name: 'Rose Gold',
    primary: '#e11d48',
    secondary: '#fce7f3',
    accent: '#fbcfe8'
  },
  {
    name: 'Emerald',
    primary: '#059669',
    secondary: '#d1fae5',
    accent: '#a7f3d0'
  },
  {
    name: 'Indigo',
    primary: '#4338ca',
    secondary: '#e0e7ff',
    accent: '#c7d2fe'
  }
];

export function ColorThemeCustomizer() {
  const { theme, customColors, updateCustomColors, resetColors } = useTheme();
  const [customTheme, setCustomTheme] = useState({
    primary: customColors?.primary || '#030213',
    secondary: customColors?.secondary || '#f1f5f9',
    accent: customColors?.accent || '#e9ebef'
  });

  const applyPresetTheme = (presetTheme: ColorTheme) => {
    const colors = {
      primary: presetTheme.primary,
      secondary: presetTheme.secondary,
      accent: presetTheme.accent
    };
    
    setCustomTheme(colors);
    updateCustomColors(colors);
    toast.success(`Applied ${presetTheme.name} theme`);
  };

  const applyCustomTheme = () => {
    updateCustomColors(customTheme);
    toast.success('Custom theme applied');
  };

  const handleReset = () => {
    resetColors();
    setCustomTheme({
      primary: '#030213',
      secondary: '#f1f5f9',
      accent: '#e9ebef'
    });
    toast.success('Reset to default theme');
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm">
          <Palette className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <Card className="border-0 shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center justify-between">
              Theme Customizer
              <Button variant="ghost" size="sm" onClick={handleReset}>
                <RotateCcw className="h-4 w-4" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Preset Themes */}
            <div>
              <Label className="text-sm font-medium">Preset Themes</Label>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {presetThemes.map((presetTheme) => (
                  <Button
                    key={presetTheme.name}
                    variant="outline"
                    size="sm"
                    className="h-auto p-2 flex flex-col items-start gap-1"
                    onClick={() => applyPresetTheme(presetTheme)}
                  >
                    <span className="text-xs font-medium">{presetTheme.name}</span>
                    <div className="flex gap-1">
                      <div 
                        className="w-3 h-3 rounded-full border border-border"
                        style={{ backgroundColor: presetTheme.primary }}
                      />
                      <div 
                        className="w-3 h-3 rounded-full border border-border"
                        style={{ backgroundColor: presetTheme.secondary }}
                      />
                      <div 
                        className="w-3 h-3 rounded-full border border-border"
                        style={{ backgroundColor: presetTheme.accent }}
                      />
                    </div>
                  </Button>
                ))}
              </div>
            </div>

            <Separator />

            {/* Custom Colors */}
            <div>
              <Label className="text-sm font-medium">Custom Colors</Label>
              <div className="space-y-3 mt-2">
                <div className="flex items-center gap-3">
                  <Label htmlFor="primary-color" className="text-sm w-16">Primary</Label>
                  <input
                    id="primary-color"
                    type="color"
                    value={customTheme.primary}
                    onChange={(e) => setCustomTheme({...customTheme, primary: e.target.value})}
                    className="w-12 h-8 rounded border border-border cursor-pointer"
                  />
                  <span className="text-xs text-muted-foreground font-mono">
                    {customTheme.primary}
                  </span>
                </div>
                
                <div className="flex items-center gap-3">
                  <Label htmlFor="secondary-color" className="text-sm w-16">Secondary</Label>
                  <input
                    id="secondary-color"
                    type="color"
                    value={customTheme.secondary}
                    onChange={(e) => setCustomTheme({...customTheme, secondary: e.target.value})}
                    className="w-12 h-8 rounded border border-border cursor-pointer"
                  />
                  <span className="text-xs text-muted-foreground font-mono">
                    {customTheme.secondary}
                  </span>
                </div>
                
                <div className="flex items-center gap-3">
                  <Label htmlFor="accent-color" className="text-sm w-16">Accent</Label>
                  <input
                    id="accent-color"
                    type="color"
                    value={customTheme.accent}
                    onChange={(e) => setCustomTheme({...customTheme, accent: e.target.value})}
                    className="w-12 h-8 rounded border border-border cursor-pointer"
                  />
                  <span className="text-xs text-muted-foreground font-mono">
                    {customTheme.accent}
                  </span>
                </div>
              </div>
              
              <Button 
                onClick={applyCustomTheme}
                size="sm" 
                className="w-full mt-3"
              >
                Apply Custom Theme
              </Button>
            </div>

            <Separator />

            {/* Preview */}
            <div>
              <Label className="text-sm font-medium">Preview</Label>
              <div className="mt-2 p-3 border border-border rounded-lg space-y-2">
                <div 
                  className="h-6 rounded flex items-center px-2 text-white text-xs"
                  style={{ backgroundColor: customTheme.primary }}
                >
                  Primary Color
                </div>
                <div 
                  className="h-6 rounded flex items-center px-2 text-xs"
                  style={{ 
                    backgroundColor: customTheme.secondary,
                    color: theme === 'dark' ? '#fff' : '#000'
                  }}
                >
                  Secondary Color
                </div>
                <div 
                  className="h-6 rounded flex items-center px-2 text-xs"
                  style={{ 
                    backgroundColor: customTheme.accent,
                    color: theme === 'dark' ? '#fff' : '#000'
                  }}
                >
                  Accent Color
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </PopoverContent>
    </Popover>
  );
}