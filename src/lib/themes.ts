import type { ColorMode, ThemeId } from '../types';

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  description: string;
  defaultMode: ColorMode;
  swatches: [string, string, string];
}

export const THEMES: ThemeMeta[] = [
  {
    id: 'lavender-dream',
    name: 'Lavender Dream',
    description: 'Light purple, soft lavender & crisp white',
    defaultMode: 'light',
    swatches: ['#faf8ff', '#ede5ff', '#7c3aed'],
  },
  {
    id: 'midnight-purple',
    name: 'Midnight Purple',
    description: 'Deep purple, rich black & subtle violet',
    defaultMode: 'dark',
    swatches: ['#090611', '#1e1534', '#a855f7'],
  },
  {
    id: 'ocean-blue',
    name: 'Ocean Blue',
    description: 'Light sky blue, deep navy & crisp white',
    defaultMode: 'light',
    swatches: ['#f4f9ff', '#dbeafe', '#1d4ed8'],
  },
  {
    id: 'blush-pink',
    name: 'Blush Pink',
    description: 'Light pink, rose accents & soft white',
    defaultMode: 'light',
    swatches: ['#fff8fa', '#ffe4eb', '#e11d48'],
  },
  {
    id: 'dark-mode',
    name: 'Dark Mode',
    description: 'Pure black, charcoal & subtle grey',
    defaultMode: 'dark',
    swatches: ['#09090b', '#222226', '#e4e4e7'],
  },
  {
    id: 'fresh-green',
    name: 'Fresh Green',
    description: 'Sage green, soft mint & warm cream',
    defaultMode: 'light',
    swatches: ['#f6faf5', '#dcfce7', '#15803d'],
  },
  {
    id: 'sunset-peach',
    name: 'Sunset Peach',
    description: 'Warm cream, apricot glow & terracotta',
    defaultMode: 'light',
    swatches: ['#fffaf5', '#ffedd5', '#ea580c'],
  },
  {
    id: 'nordic-slate',
    name: 'Nordic Slate',
    description: 'Midnight slate, frosted steel & teal glow',
    defaultMode: 'dark',
    swatches: ['#0b1120', '#1e293b', '#2dd4bf'],
  },
];
