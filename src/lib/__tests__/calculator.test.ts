import { describe, expect, it } from 'vitest';
import type { CalculationInput } from '../../types/protein';
import { calculateProteinMetrics } from '../calculator';
import { CATEGORY_META, HK_BENCHMARK_PRODUCTS, evaluateBenchmark } from '../../data/hkBenchmarks';
import { DEFAULT_FX_RATES } from '../units';
import { createBackupPayload, parseAndValidateBackup } from '../backup';

function makeInput(overrides: Partial<CalculationInput>): CalculationInput {
  return {
    category: 'wpc',
    price: 459,
    currency: 'HKD',
    proteinBasis: 'per_serving',
    proteinAmount: 24,
    servingsPerPack: 68,
    netWeightPerPack: null,
    netWeightUnit: 'lb',
    servingWeightG: null,
    calories: null,
    ...overrides,
  };
}

describe('calculateProteinMetrics (V3)', () => {
  it('1. calculates per-serving without serving weight (ON 5lb HKTV)', () => {
    const res = calculateProteinMetrics(
      makeInput({
        category: 'wpc',
        price: 950,
        servingsPerPack: 73,
        proteinAmount: 24,
        netWeightPerPack: null,
      })
    );
    expect(res.status).toBe('ready');
    expect(res.totalProteinG).toBeCloseTo(1752, 2);
    expect(res.hkdPerGramProtein).toBeCloseTo(950 / 1752, 4);
    expect(res.inferredServingWeightG).toBeNull();
    expect(res.inferredProteinPer100G).toBeNull();
    expect(res.purityPercent).toBeNull();

    const evalWpc = evaluateBenchmark(res.hkdPerGramProtein!, CATEGORY_META.wpc.defaultThresholds);
    expect(evalWpc.tier).toBe('expensive');
  });

  it('2. auto-infers serving weight, purity & per-100g protein when net weight is added', () => {
    const res = calculateProteinMetrics(
      makeInput({
        category: 'wpc',
        price: 459,
        servingsPerPack: 68,
        proteinAmount: 24,
        netWeightPerPack: 5,
        netWeightUnit: 'lb',
      })
    );
    const expectedServingG = (5 * 453.59237) / 68;
    const expectedPer100 = (24 / expectedServingG) * 100;
    expect(res.status).toBe('ready');
    expect(res.inferredServingWeightFromNet).toBe(true);
    expect(res.inferredServingWeightG).toBeCloseTo(expectedServingG, 2);
    expect(res.inferredProteinPer100G).toBeCloseTo(expectedPer100, 1);
    expect(res.purityPercent).toBeCloseTo(expectedPer100, 1);
  });

  it('3. per-100g + net weight + servings auto-infers per-serving protein & serving weight', () => {
    const res = calculateProteinMetrics(
      makeInput({
        category: 'wpc',
        price: 459,
        proteinBasis: 'per_100',
        proteinAmount: 80,
        servingsPerPack: 68,
        netWeightPerPack: 5,
        netWeightUnit: 'lb',
      })
    );
    const netG = 5 * 453.59237;
    expect(res.status).toBe('ready');
    expect(res.totalProteinG).toBeCloseTo((netG / 100) * 80, 1);
    expect(res.inferredServingWeightG).toBeCloseTo(netG / 68, 2);
    expect(res.inferredProteinPerServingG).toBeCloseTo(((netG / 100) * 80) / 68, 2);
    expect(res.purityPercent).toBe(80);
  });

  it('4. separates WPC vs WPI thresholds cleanly for the same HK$0.54/g', () => {
    const hkdPerG = 0.5422;
    expect(evaluateBenchmark(hkdPerG, CATEGORY_META.wpc.defaultThresholds).tier).toBe('expensive');
    expect(evaluateBenchmark(hkdPerG, CATEGORY_META.wpi.defaultThresholds).tier).toBe('average');
  });

  it('5. evaluates Egg White Protein against dedicated HK egg_white benchmark', () => {
    const res = calculateProteinMetrics(
      makeInput({
        category: 'egg_white',
        price: 368,
        servingsPerPack: 23,
        proteinAmount: 20,
      })
    );
    expect(res.status).toBe('ready');
    expect(res.hkdPerGramProtein).toBeCloseTo(0.8, 4);
    expect(
      evaluateBenchmark(res.hkdPerGramProtein!, CATEGORY_META.egg_white.defaultThresholds).tier
    ).toBe('average');
  });

  it('6. calculates per-100g solid food (frozen chicken breast 1kg)', () => {
    const res = calculateProteinMetrics(
      makeInput({
        category: 'food',
        price: 48,
        proteinBasis: 'per_100',
        proteinAmount: 23,
        servingsPerPack: null,
        netWeightPerPack: 1,
        netWeightUnit: 'kg',
      })
    );
    expect(res.status).toBe('ready');
    expect(res.isLiquid).toBe(false);
    expect(res.totalProteinG).toBeCloseTo(230, 2);
    expect(res.hkdPerGramProtein).toBeCloseTo(48 / 230, 4);
    expect(res.purityPercent).toBe(23);
    expect(res.proteinPer100ml).toBeNull();
    expect(
      evaluateBenchmark(res.hkdPerGramProtein!, CATEGORY_META.food.defaultThresholds).tier
    ).toBe('best');
  });

  it('7. handles liquid units (ml/L) without displaying purity %', () => {
    const res = calculateProteinMetrics(
      makeInput({
        category: 'food',
        price: 15,
        proteinBasis: 'per_100',
        proteinAmount: 3.3,
        servingsPerPack: 4,
        netWeightPerPack: 1,
        netWeightUnit: 'L',
      })
    );
    expect(res.status).toBe('ready');
    expect(res.isLiquid).toBe(true);
    expect(res.purityPercent).toBeNull();
    expect(res.proteinPer100ml).toBe(3.3);
    expect(res.totalProteinG).toBeCloseTo(33, 2);
    expect(res.inferredProteinPerServingG).toBeCloseTo(8.25, 2);
    expect(res.hkdPerGramProtein).toBeCloseTo(15 / 33, 4);
  });

  it('8. auto-infers total servings when net weight + serving weight are filled without servings', () => {
    const res = calculateProteinMetrics(
      makeInput({
        price: 400,
        servingsPerPack: null,
        netWeightPerPack: 1,
        netWeightUnit: 'kg',
        servingWeightG: 25,
        proteinAmount: 20,
      })
    );
    expect(res.status).toBe('ready');
    expect(res.inferredServingsFromWeight).toBe(true);
    expect(res.totalServings).toBeCloseTo(40, 2);
    expect(res.totalProteinG).toBeCloseTo(800, 2);
    expect(res.hkdPerGramProtein).toBeCloseTo(0.5, 4);
    expect(res.purityPercent).toBeCloseTo(80, 1);
  });

  it('9. converts foreign currency using fxRates', () => {
    const res = calculateProteinMetrics(
      makeInput({
        price: 49.99,
        currency: 'USD',
        servingsPerPack: 50,
        proteinAmount: 24,
      }),
      DEFAULT_FX_RATES
    );
    expect(res.status).toBe('ready');
    expect(res.effectiveTotalHKD).toBeCloseTo(49.99 * DEFAULT_FX_RATES.USD, 2);
  });

  it('10. computes calorie ratio and guards invalid/low purity warnings', () => {
    const lean = calculateProteinMetrics(
      makeInput({
        proteinAmount: 24,
        servingsPerPack: 73,
        calories: 120,
      })
    );
    expect(lean.proteinCalorieRatioPercent).toBeCloseTo(80, 1);
    expect(lean.proteinPer100Kcal).toBeCloseTo(20, 1);
    expect(lean.calorieVerdict).toBe('lean');

    const invalidPurity = calculateProteinMetrics(
      makeInput({
        proteinAmount: 35,
        servingsPerPack: 30,
        netWeightPerPack: 900,
        netWeightUnit: 'g',
      })
    );
    expect(invalidPurity.status).toBe('invalid');
    expect(invalidPurity.warnings[0]).toContain('超過 100%');

    const lowPurity = calculateProteinMetrics(
      makeInput({
        category: 'plant',
        proteinAmount: 15,
        servingsPerPack: 20,
        netWeightPerPack: 1,
        netWeightUnit: 'kg',
      })
    );
    expect(lowPurity.status).toBe('ready');
    expect(lowPurity.warnings.some((w) => w.includes('低於 50%'))).toBe(true);
  });

  it('11. all built-in HK benchmark presets calculate cleanly with status ready', () => {
    for (const item of HK_BENCHMARK_PRODUCTS) {
      const res = calculateProteinMetrics(item.presetInput, DEFAULT_FX_RATES);
      expect(res.status, `Preset ${item.id} failed`).toBe('ready');
      expect(res.hkdPerGramProtein).toBeGreaterThan(0);
    }
  });
});

describe('backup & restore (V3)', () => {
  it('12. roundtrips v2 backup, accepts v1 backup, and rejects corrupt JSON', () => {
    const payload = createBackupPayload(
      { wpc: { bestMax: 0.25, cheapMax: 0.35, averageMax: 0.48, expensiveMax: 0.6, median: 0.4 } },
      DEFAULT_FX_RATES
    );

    const parsed = parseAndValidateBackup(JSON.stringify(payload));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.version).toBe(2);
      expect(parsed.data.customThresholds.wpc?.bestMax).toBe(0.25);
    }

    const v1Parsed = parseAndValidateBackup(
      JSON.stringify({
        version: 1,
        exportedAt: '2026-12-07T00:00:00Z',
        savedProducts: [],
        customThresholds: {},
        fxRates: DEFAULT_FX_RATES,
      })
    );
    expect(v1Parsed.ok).toBe(true);

    expect(parseAndValidateBackup('{bad json').ok).toBe(false);
  });
});
