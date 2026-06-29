export interface ThemePalette {
  primary: string;      // Tailwind class or hex color
  secondary: string;
  accent: string;
  gradientFrom: string;
  gradientTo: string;
}

export const PRODUCT_THEMES: Record<string, ThemePalette> = {
  memory: {
    primary: 'violet-600',
    secondary: 'indigo-500',
    accent: 'fuchsia-500',
    gradientFrom: 'from-violet-600/20',
    gradientTo: 'to-indigo-500/20',
  },
  employees: {
    primary: 'indigo-600',
    secondary: 'purple-500',
    accent: 'pink-500',
    gradientFrom: 'from-indigo-600/20',
    gradientTo: 'to-purple-500/20',
  },
  reality: {
    primary: 'sky-600',
    secondary: 'emerald-500',
    accent: 'cyan-400',
    gradientFrom: 'from-sky-600/20',
    gradientTo: 'to-emerald-500/20',
  },
  'enterprise-search': {
    primary: 'blue-600',
    secondary: 'slate-500',
    accent: 'indigo-400',
    gradientFrom: 'from-blue-600/20',
    gradientTo: 'to-slate-500/20',
  },
  vault: {
    primary: 'emerald-600',
    secondary: 'teal-500',
    accent: 'green-400',
    gradientFrom: 'from-emerald-600/20',
    gradientTo: 'to-teal-500/20',
  },
  contract: {
    primary: 'amber-700',
    secondary: 'stone-600',
    accent: 'yellow-500',
    gradientFrom: 'from-amber-700/20',
    gradientTo: 'to-stone-600/20',
  },
  feedback: {
    primary: 'orange-600',
    secondary: 'rose-500',
    accent: 'amber-500',
    gradientFrom: 'from-orange-600/20',
    gradientTo: 'to-rose-500/20',
  },
  'knowledge-graph': {
    primary: 'fuchsia-600',
    secondary: 'indigo-500',
    accent: 'violet-500',
    gradientFrom: 'from-fuchsia-600/20',
    gradientTo: 'to-indigo-500/20',
  },
  shopping: {
    primary: 'rose-600',
    secondary: 'pink-500',
    accent: 'purple-500',
    gradientFrom: 'from-rose-600/20',
    gradientTo: 'to-pink-500/20',
  },
  investment: {
    primary: 'emerald-600',
    secondary: 'cyan-500',
    accent: 'sky-500',
    gradientFrom: 'from-emerald-600/20',
    gradientTo: 'to-cyan-500/20',
  },
  creators: {
    primary: 'violet-600',
    secondary: 'fuchsia-500',
    accent: 'pink-500',
    gradientFrom: 'from-violet-600/20',
    gradientTo: 'to-fuchsia-500/20',
  },
  learning: {
    primary: 'amber-500',
    secondary: 'yellow-600',
    accent: 'orange-500',
    gradientFrom: 'from-amber-500/20',
    gradientTo: 'to-yellow-600/20',
  },
  sustainability: {
    primary: 'green-600',
    secondary: 'emerald-500',
    accent: 'teal-400',
    gradientFrom: 'from-green-600/20',
    gradientTo: 'to-emerald-500/20',
  },
};

export const getTheme = (productId: string): ThemePalette => {
  return PRODUCT_THEMES[productId] || PRODUCT_THEMES.memory;
};
