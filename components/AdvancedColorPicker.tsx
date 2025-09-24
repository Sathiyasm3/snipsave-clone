import React, { useState, useEffect } from 'react';
import { Palette, RotateCcw, Shuffle, Pipette, Copy, Check } from 'lucide-react';
import { useTheme } from './ThemeContext';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Label } from './ui/label';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Separator } from './ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Slider } from './ui/slider';
import { toast } from 'sonner@2.0.3';
import { 
  lightenColor, 
  getComplementaryColor, 
  getTriadicColors, 
  getAnalogousColors,
  generateRandomColor,
  hexToHsl,
  hslToHex,
  isColorDark
} from '../utils/colorUtils';

interface ColorTheme {
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  category: string;
}

const colorCategories = {
  'Modern': [
    { name: 'Midnight Blue', primary: '#1e293b', secondary: '#f1f5f9', accent: '#e2e8f0' },
    { name: 'Slate Gray', primary: '#475569', secondary: '#f8fafc', accent: '#e2e8f0' },
    { name: 'Charcoal', primary: '#374151', secondary: '#f9fafb', accent: '#f3f4f6' },
  ],
  'Vibrant': [
    { name: 'Electric Blue', primary: '#3b82f6', secondary: '#dbeafe', accent: '#bfdbfe' },
    { name: 'Emerald Green', primary: '#10b981', secondary: '#d1fae5', accent: '#a7f3d0' },
    { name: 'Hot Pink', primary: '#ec4899', secondary: '#fce7f3', accent: '#f9a8d4' },
    { name: 'Purple Pulse', primary: '#8b5cf6', secondary: '#f3e8ff', accent: '#ddd6fe' },
  ],
  'Nature': [
    { name: 'Forest Green', primary: '#16a34a', secondary: '#dcfce7', accent: '#bbf7d0' },
    { name: 'Ocean Blue', primary: '#0284c7', secondary: '#e0f2fe', accent: '#7dd3fc' },
    { name: 'Sunset Orange', primary: '#ea580c', secondary: '#fed7aa', accent: '#fdba74' },
    { name: 'Earth Brown', primary: '#a16207', secondary: '#fef3c7', accent: '#fde68a' },
  ],
  'Pastels': [
    { name: 'Soft Lavender', primary: '#a78bfa', secondary: '#f5f3ff', accent: '#e4d4ff' },
    { name: 'Mint Green', primary: '#6ee7b7', secondary: '#f0fdf4', accent: '#bbf7d0' },
    { name: 'Peach', primary: '#fbb6ac', secondary: '#fff7ed', accent: '#fed7aa' },
    { name: 'Sky Blue', primary: '#7dd3fc', secondary: '#f0f9ff', accent: '#bae6fd' },
  ]
};

export function AdvancedColorPicker() {
  const { theme, customColors, updateCustomColors, resetColors } = useTheme();
  const [activeTab, setActiveTab] = useState('presets');
  const [copiedColor, setCopiedColor] = useState<string | null>(null);
  const [customTheme, setCustomTheme] = useState({
    primary: customColors?.primary || '#030213',
    secondary: customColors?.secondary || '#f1f5f9',
    accent: customColors?.accent || '#e9ebef'
  });

  // Color harmony generation using utility functions
  const generateHarmony = (baseColor: string, type: 'complementary' | 'triadic' | 'analogous') => {
    let harmonies: string[] = [];
    
    switch (type) {
      case 'complementary':
        harmonies = [
          baseColor,
          getComplementaryColor(baseColor),
          lightenColor(baseColor, 30)
        ];
        break;
      case 'triadic':
        const triadicColors = getTriadicColors(baseColor);
        harmonies = [baseColor, triadicColors[0], triadicColors[1]];
        break;
      case 'analogous':
        const analogousColors = getAnalogousColors(baseColor);
        harmonies = [baseColor, analogousColors[0], analogousColors[1]];
        break;
    }

    return {
      primary: harmonies[0],
      secondary: lightenColor(harmonies[1], 60),
      accent: lightenColor(harmonies[2], 40)
    };
  };

  const generateRandomTheme = () => {
    const primary = generateRandomColor();
    const secondary = lightenColor(primary, 70);
    const accent = lightenColor(primary, 50);

    const colors = { primary, secondary, accent };
    setCustomTheme(colors);
    updateCustomColors(colors);
    toast.success('Random theme generated!');
  };

  const copyColorToClipboard = async (color: string) => {
    try {
      await navigator.clipboard.writeText(color);
      setCopiedColor(color);
      toast.success(`Copied ${color} to clipboard`);
      setTimeout(() => setCopiedColor(null), 2000);
    } catch (err) {
      toast.error('Failed to copy color');
    }
  };

  const applyPresetTheme = (preset: ColorTheme) => {
    const colors = {
      primary: preset.primary,
      secondary: preset.secondary,
      accent: preset.accent
    };
    
    setCustomTheme(colors);
    updateCustomColors(colors);
    toast.success(`Applied ${preset.name} theme`);
  };

  const applyHarmonyTheme = (harmonyType: 'complementary' | 'triadic' | 'analogous') => {
    const harmony = generateHarmony(customTheme.primary, harmonyType);
    setCustomTheme(harmony);
    updateCustomColors(harmony);
    toast.success(`Applied ${harmonyType} harmony theme`);
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm">
          <Palette className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-96 p-0" align="end">
        <Card className="border-0 shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center justify-between">
              Color Theme Studio
              <div className="flex gap-1">
                <Button variant="ghost" size="sm" onClick={generateRandomTheme}>
                  <Shuffle className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="sm" onClick={resetColors}>
                  <RotateCcw className="h-4 w-4" />
                </Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="presets">Presets</TabsTrigger>
                <TabsTrigger value="custom">Custom</TabsTrigger>
                <TabsTrigger value="harmony">Harmony</TabsTrigger>
              </TabsList>

              <TabsContent value="presets" className="space-y-4 mt-4">
                {Object.entries(colorCategories).map(([category, themes]) => (
                  <div key={category}>
                    <Label className="text-sm font-medium">{category}</Label>
                    <div className="grid grid-cols-1 gap-2 mt-2">
                      {themes.map((preset) => (
                        <Button
                          key={preset.name}
                          variant="outline"
                          size="sm"
                          className="h-auto p-3 flex items-center justify-between"
                          onClick={() => applyPresetTheme({ ...preset, category })}
                        >
                          <span className="text-sm">{preset.name}</span>
                          <div className="flex gap-1">
                            <div 
                              className="w-4 h-4 rounded-full border border-border"
                              style={{ backgroundColor: preset.primary }}
                            />
                            <div 
                              className="w-4 h-4 rounded-full border border-border"
                              style={{ backgroundColor: preset.secondary }}
                            />
                            <div 
                              className="w-4 h-4 rounded-full border border-border"
                              style={{ backgroundColor: preset.accent }}
                            />
                          </div>
                        </Button>
                      ))}
                    </div>
                  </div>
                ))}
              </TabsContent>

              <TabsContent value="custom" className="space-y-4 mt-4">
                <div className="space-y-4">
                  {[
                    { key: 'primary', label: 'Primary', description: 'Main brand color' },
                    { key: 'secondary', label: 'Secondary', description: 'Background elements' },
                    { key: 'accent', label: 'Accent', description: 'Highlights & details' }
                  ].map(({ key, label, description }) => (
                    <div key={key} className="space-y-2">
                      <Label className="text-sm font-medium">{label}</Label>
                      <p className="text-xs text-muted-foreground">{description}</p>
                      <div className="flex items-center gap-3">
                        <input
                          type="color"
                          value={customTheme[key as keyof typeof customTheme]}
                          onChange={(e) => setCustomTheme({
                            ...customTheme, 
                            [key]: e.target.value
                          })}
                          className="w-16 h-10 rounded border border-border cursor-pointer"
                        />
                        <div className="flex-1 flex items-center justify-between bg-muted rounded p-2">
                          <span className="text-sm font-mono">
                            {customTheme[key as keyof typeof customTheme]}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyColorToClipboard(customTheme[key as keyof typeof customTheme])}
                          >
                            {copiedColor === customTheme[key as keyof typeof customTheme] ? 
                              <Check className="h-4 w-4 text-green-600" /> : 
                              <Copy className="h-4 w-4" />
                            }
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  <Button 
                    onClick={() => updateCustomColors(customTheme)}
                    className="w-full mt-4"
                  >
                    Apply Custom Theme
                  </Button>
                </div>
              </TabsContent>

              <TabsContent value="harmony" className="space-y-4 mt-4">
                <div>
                  <Label className="text-sm font-medium">Base Color</Label>
                  <div className="flex items-center gap-3 mt-2">
                    <input
                      type="color"
                      value={customTheme.primary}
                      onChange={(e) => setCustomTheme({
                        ...customTheme, 
                        primary: e.target.value
                      })}
                      className="w-16 h-10 rounded border border-border cursor-pointer"
                    />
                    <span className="text-sm font-mono">{customTheme.primary}</span>
                  </div>
                </div>

                <Separator />

                <div className="space-y-3">
                  <Label className="text-sm font-medium">Color Harmonies</Label>
                  
                  {[
                    { type: 'complementary' as const, name: 'Complementary', desc: 'Opposite colors' },
                    { type: 'triadic' as const, name: 'Triadic', desc: 'Three evenly spaced colors' },
                    { type: 'analogous' as const, name: 'Analogous', desc: 'Adjacent colors' }
                  ].map(({ type, name, desc }) => {
                    const harmony = generateHarmony(customTheme.primary, type);
                    return (
                      <Button
                        key={type}
                        variant="outline"
                        className="w-full h-auto p-3 flex items-center justify-between"
                        onClick={() => applyHarmonyTheme(type)}
                      >
                        <div className="text-left">
                          <div className="font-medium text-sm">{name}</div>
                          <div className="text-xs text-muted-foreground">{desc}</div>
                        </div>
                        <div className="flex gap-1">
                          <div 
                            className="w-4 h-4 rounded-full border border-border"
                            style={{ backgroundColor: harmony.primary }}
                          />
                          <div 
                            className="w-4 h-4 rounded-full border border-border"
                            style={{ backgroundColor: harmony.secondary }}
                          />
                          <div 
                            className="w-4 h-4 rounded-full border border-border"
                            style={{ backgroundColor: harmony.accent }}
                          />
                        </div>
                      </Button>
                    );
                  })}
                </div>
              </TabsContent>
            </Tabs>

            <Separator className="my-4" />

            {/* Live Preview */}
            <div>
              <Label className="text-sm font-medium">Live Preview</Label>
              <div className="mt-2 p-4 border border-border rounded-lg space-y-3">
                <div 
                  className="h-8 rounded flex items-center px-3 text-white text-sm font-medium"
                  style={{ backgroundColor: customTheme.primary }}
                >
                  Primary Button
                </div>
                <div 
                  className="h-8 rounded flex items-center px-3 text-sm border"
                  style={{ 
                    backgroundColor: customTheme.secondary,
                    borderColor: customTheme.primary,
                    color: isColorDark(customTheme.secondary) ? '#fff' : '#000'
                  }}
                >
                  Secondary Element
                </div>
                <div 
                  className="h-6 rounded flex items-center px-2 text-xs"
                  style={{ 
                    backgroundColor: customTheme.accent,
                    color: isColorDark(customTheme.accent) ? '#fff' : '#000'
                  }}
                >
                  Accent Badge
                </div>
                
                {/* Color Info */}
                <div className="text-xs text-muted-foreground space-y-1 pt-2 border-t border-border">
                  <div>Primary: {customTheme.primary} {isColorDark(customTheme.primary) ? '(Dark)' : '(Light)'}</div>
                  <div>HSL: {(() => {
                    const hsl = hexToHsl(customTheme.primary);
                    return `${hsl.h}°, ${hsl.s}%, ${hsl.l}%`;
                  })()}</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </PopoverContent>
    </Popover>
  );
}