import { describe, expect, it } from 'vitest';
import type { CalculationInput, CompareItem, ProductCategory } from '../../types/protein';
import { CATEGORY_META } from '../../data/hkBenchmarks';
import { DEFAULT_FX_RATES } from '../units';
import { buildDefaultCompareName, evaluateCompareItems } from '../compare';

const getDefaultThresholds = (category: ProductCategory) => CATEGORY_META[category].defaultThresholds;

function makeInput(overrides: Partial<CalculationInput>): CalculationInput {
  return {
    category: 'wpc',
    price: 459,
    currency: 'HKD',
    proteinBasis: 'per_serving',
    proteinAmount: 24,
    servingsPerPack: 68,
    netWeightPerPack: 5,
    netWeightUnit: 'lb',
    servingWeightG: null,
    calories: 130,
    ...overrides,
  };
}

function makeCompareItem(
  id: string,
  name: string,
  addedAt: number,
  overrides: Partial<CalculationInput>
): CompareItem {
  return {
    id,
    name,
    addedAt,
    input: makeInput(overrides),
  };
}

describe('compare engine', () => {
  it('ranks cheapest first, awards winner badges, and computes savings per 1kg protein', () => {
    const items: CompareItem[] = [
      makeCompareItem('on', 'ON Gold Standard 5lb', 1000, {
        price: 600,
        servingsPerPack: 73,
        proteinAmount: 24,
        netWeightPerPack: 5,
        netWeightUnit: 'lb',
        calories: 120, // 80% protein calories -> leanest, ~77.3% purity -> highest purity
      }),
      makeCompareItem('mp', 'Myprotein 2.5kg', 2000, {
        price: 430,
        servingsPerPack: 83,
        proteinAmount: 21,
        netWeightPerPack: 2.5,
        netWeightUnit: 'kg',
        calories: 114, // ~73.7% protein calories, ~69.7% purity
      }),
    ];

    const summary = evaluateCompareItems(items, DEFAULT_FX_RATES, getDefaultThresholds, 'cheapest');

    expect(summary.evaluated.map((e) => e.item.id)).toEqual(['mp', 'on']);
    expect(summary.bestItem?.item.id).toBe('mp');
    expect(summary.worstItem?.item.id).toBe('on');

    const mp = summary.evaluated[0];
    const on = summary.evaluated[1];

    expect(mp.rank).toBe(1);
    expect(mp.isCheapest).toBe(true);
    expect(mp.isHighestPurity).toBe(false);
    expect(mp.isLeanest).toBe(false);
    expect(mp.diffPercentFromBest).toBe(0);

    expect(on.rank).toBe(2);
    expect(on.isCheapest).toBe(false);
    expect(on.isHighestPurity).toBe(true);
    expect(on.isLeanest).toBe(true);
    expect(on.diffPercentFromBest).toBeGreaterThan(30);

    expect(summary.savingsPerKgProteinHKD).toBeGreaterThan(90);
  });

  it('supports sorting by recent addedAt while preserving price rank numbers', () => {
    const items: CompareItem[] = [
      makeCompareItem('cheap-old', 'Cheap Old', 1000, { price: 350, servingsPerPack: 80, proteinAmount: 24 }),
      makeCompareItem('expensive-new', 'Expensive New', 5000, { price: 700, servingsPerPack: 70, proteinAmount: 24 }),
    ];

    const summary = evaluateCompareItems(items, DEFAULT_FX_RATES, getDefaultThresholds, 'recent');
    expect(summary.evaluated.map((e) => e.item.id)).toEqual(['expensive-new', 'cheap-old']);
    expect(summary.evaluated[0].rank).toBe(2);
    expect(summary.evaluated[1].rank).toBe(1);
  });

  it('does not award winner badges when only 1 item is present', () => {
    const items: CompareItem[] = [
      makeCompareItem('single', 'Only Item', 1000, { price: 459 }),
    ];

    const summary = evaluateCompareItems(items, DEFAULT_FX_RATES, getDefaultThresholds, 'cheapest');
    expect(summary.evaluated[0].rank).toBe(1);
    expect(summary.evaluated[0].isCheapest).toBe(false);
    expect(summary.evaluated[0].isHighestPurity).toBe(false);
    expect(summary.evaluated[0].isLeanest).toBe(false);
    expect(summary.savingsPerKgProteinHKD).toBeNull();
  });

  it('excludes liquid products from solid purity winner comparison', () => {
    const items: CompareItem[] = [
      makeCompareItem('liquid', 'Soymilk 1L', 1000, {
        category: 'food',
        price: 15,
        proteinBasis: 'per_100',
        proteinAmount: 3.3,
        servingsPerPack: 4,
        netWeightPerPack: 1,
        netWeightUnit: 'L',
        calories: 38,
      }),
      makeCompareItem('solid', 'Whey 5lb', 2000, {
        category: 'wpc',
        price: 459,
        servingsPerPack: 68,
        proteinAmount: 24,
        netWeightPerPack: 5,
        netWeightUnit: 'lb',
        calories: 130,
      }),
    ];

    const summary = evaluateCompareItems(items, DEFAULT_FX_RATES, getDefaultThresholds, 'cheapest');
    // Only 1 solid item has purity, so neither should be marked isHighestPurity
    expect(summary.evaluated.every((e) => e.isHighestPurity === false)).toBe(true);
  });

  it('recomputes foreign currency compare items live when FX rates change', () => {
    const items: CompareItem[] = [
      makeCompareItem('usd-item', 'iHerb Whey', 1000, {
        price: 50,
        currency: 'USD',
        servingsPerPack: 50,
        proteinAmount: 24,
      }),
    ];

    const s1 = evaluateCompareItems(items, { ...DEFAULT_FX_RATES, USD: 7.8 }, getDefaultThresholds);
    const s2 = evaluateCompareItems(items, { ...DEFAULT_FX_RATES, USD: 8.5 }, getDefaultThresholds);

    expect(s2.evaluated[0].result.hkdPerGramProtein!).toBeGreaterThan(
      s1.evaluated[0].result.hkdPerGramProtein!
    );
  });

  it('builds readable default compare names', () => {
    expect(buildDefaultCompareName(makeInput({ category: 'wpc', currency: 'HKD', price: 459 }))).toBe(
      '濃縮乳清 · HK$459'
    );
    expect(buildDefaultCompareName(makeInput({ category: 'wpi', currency: 'USD', price: 59.5 }))).toBe(
      '分離乳清 · US$59.5'
    );
  });
});
