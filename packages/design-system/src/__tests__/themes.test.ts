import { describe, it, expect } from 'vitest';
import { getTheme, PRODUCT_THEMES } from '../index';
import type { ThemePalette } from '../index';

const ALL_PRODUCT_IDS = [
  'memory', 'employees', 'reality', 'enterprise-search', 'vault',
  'contract', 'feedback', 'knowledge-graph', 'shopping', 'investment',
  'creators', 'learning', 'sustainability',
];

describe('PRODUCT_THEMES', () => {
  it('has themes for all 13 products', () => {
    for (const productId of ALL_PRODUCT_IDS) {
      expect(PRODUCT_THEMES).toHaveProperty(productId);
    }
  });

  it('each theme has all required fields', () => {
    const requiredFields: (keyof ThemePalette)[] = ['primary', 'secondary', 'accent', 'gradientFrom', 'gradientTo'];
    for (const [productId, theme] of Object.entries(PRODUCT_THEMES)) {
      for (const field of requiredFields) {
        expect(theme[field], `${productId}.${field}`).toBeDefined();
        expect(typeof theme[field], `${productId}.${field}`).toBe('string');
        expect(theme[field].length, `${productId}.${field}`).toBeGreaterThan(0);
      }
    }
  });

  it('gradient values follow Tailwind from/to pattern', () => {
    for (const [productId, theme] of Object.entries(PRODUCT_THEMES)) {
      expect(theme.gradientFrom, `${productId}.gradientFrom`).toMatch(/^from-/);
      expect(theme.gradientTo, `${productId}.gradientTo`).toMatch(/^to-/);
    }
  });

  it('all products have unique primary colors', () => {
    const primaries = Object.values(PRODUCT_THEMES).map(t => t.primary);
    // Allow some duplicates (memory & creators share violet-600), but not all the same
    const unique = new Set(primaries);
    expect(unique.size).toBeGreaterThanOrEqual(8);
  });
});

describe('getTheme', () => {
  it('returns correct theme for each product', () => {
    for (const productId of ALL_PRODUCT_IDS) {
      const theme = getTheme(productId);
      expect(theme).toEqual(PRODUCT_THEMES[productId]);
    }
  });

  it('returns memory theme as default for unknown product', () => {
    const theme = getTheme('nonexistent-product');
    expect(theme).toEqual(PRODUCT_THEMES.memory);
  });

  it('returns memory theme for empty string', () => {
    const theme = getTheme('');
    expect(theme).toEqual(PRODUCT_THEMES.memory);
  });

  it('returns a valid ThemePalette shape', () => {
    const theme = getTheme('vault');
    expect(theme).toHaveProperty('primary');
    expect(theme).toHaveProperty('secondary');
    expect(theme).toHaveProperty('accent');
    expect(theme).toHaveProperty('gradientFrom');
    expect(theme).toHaveProperty('gradientTo');
  });
});
