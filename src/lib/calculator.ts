import type { CalculationInput, CalculationResult, CalorieVerdict, FxRates } from '../types/protein';
import { DEFAULT_FX_RATES, isLiquidUnit, toBaseAmount } from './units';

function isPositiveFinite(val: number | null | undefined): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val > 0;
}

function emptyResult(
  partial: Partial<CalculationResult> & { status: 'incomplete' | 'invalid'; missingHint?: string }
): CalculationResult {
  return {
    warnings: [],
    effectiveTotalHKD: 0,
    isLiquid: false,
    totalProteinG: null,
    totalServings: null,
    inferredServingWeightG: null,
    inferredServingsFromWeight: false,
    inferredServingWeightFromNet: false,
    inferredProteinPerServingG: null,
    inferredProteinPer100G: null,
    hkdPerGramProtein: null,
    hkdPer25gProtein: null,
    hkdPerServing: null,
    purityPercent: null,
    proteinPer100ml: null,
    proteinCalorieRatioPercent: null,
    proteinPer100Kcal: null,
    calorieVerdict: null,
    ...partial,
  };
}

export function calculateProteinMetrics(
  input: CalculationInput,
  fxRates: FxRates = DEFAULT_FX_RATES
): CalculationResult {
  const isLiquid = isLiquidUnit(input.netWeightUnit);

  if (!isPositiveFinite(input.price)) {
    return emptyResult({
      status: 'incomplete',
      missingHint: '請輸入售價',
      isLiquid,
    });
  }

  const fxRate = isPositiveFinite(fxRates[input.currency]) ? fxRates[input.currency] : 1;
  const effectiveTotalHKD = input.price * fxRate;

  if (!isPositiveFinite(input.proteinAmount)) {
    return emptyResult({
      status: 'incomplete',
      missingHint: '請輸入每份蛋白或每 100g 蛋白',
      effectiveTotalHKD,
      isLiquid,
    });
  }

  const netBase = isPositiveFinite(input.netWeightPerPack)
    ? toBaseAmount(input.netWeightPerPack, input.netWeightUnit)
    : null;

  let totalProteinG: number | null = null;
  let totalServings: number | null = null;
  let inferredServingWeightG: number | null = null;
  let inferredServingsFromWeight = false;
  let inferredServingWeightFromNet = false;
  let inferredProteinPerServingG: number | null = null;
  let inferredProteinPer100G: number | null = null;
  let purityPercent: number | null = null;
  let proteinPer100ml: number | null = null;

  if (input.proteinBasis === 'per_serving') {
    if (isPositiveFinite(input.servingsPerPack)) {
      totalServings = input.servingsPerPack;
      totalProteinG = totalServings * input.proteinAmount;
      inferredProteinPerServingG = input.proteinAmount;

      if (netBase !== null) {
        inferredServingWeightG = netBase / input.servingsPerPack;
        inferredServingWeightFromNet = true;
      } else if (isPositiveFinite(input.servingWeightG)) {
        inferredServingWeightG = input.servingWeightG;
      }
    } else if (netBase !== null && isPositiveFinite(input.servingWeightG)) {
      totalServings = netBase / input.servingWeightG;
      inferredServingsFromWeight = true;
      totalProteinG = totalServings * input.proteinAmount;
      inferredServingWeightG = input.servingWeightG;
      inferredProteinPerServingG = input.proteinAmount;
    } else {
      return emptyResult({
        status: 'incomplete',
        missingHint:
          netBase !== null
            ? '補上「總份數」或「每份克數」即可算出'
            : '請輸入「總份數」（或淨重＋每份克數）',
        effectiveTotalHKD,
        isLiquid,
      });
    }

    if (inferredServingWeightG !== null && inferredServingWeightG > 0) {
      const per100 = (input.proteinAmount / inferredServingWeightG) * 100;
      inferredProteinPer100G = per100;
      if (isLiquid) {
        proteinPer100ml = per100;
      } else {
        purityPercent = per100;
      }
    }
  } else {
    // proteinBasis === 'per_100'
    if (netBase === null) {
      return emptyResult({
        status: 'incomplete',
        missingHint: isLiquid ? '請輸入包裝容量 (ml / L)' : '請輸入包裝淨重 (g / kg / lb)',
        effectiveTotalHKD,
        isLiquid,
      });
    }

    totalProteinG = (netBase / 100) * input.proteinAmount;
    inferredProteinPer100G = input.proteinAmount;
    if (isLiquid) {
      proteinPer100ml = input.proteinAmount;
    } else {
      purityPercent = input.proteinAmount;
    }

    if (isPositiveFinite(input.servingsPerPack)) {
      totalServings = input.servingsPerPack;
      inferredServingWeightG = netBase / input.servingsPerPack;
      inferredServingWeightFromNet = true;
      inferredProteinPerServingG = totalProteinG / totalServings;
    } else if (isPositiveFinite(input.servingWeightG)) {
      totalServings = netBase / input.servingWeightG;
      inferredServingsFromWeight = true;
      inferredServingWeightG = input.servingWeightG;
      inferredProteinPerServingG = (input.servingWeightG / 100) * input.proteinAmount;
    }
  }

  if (!isPositiveFinite(totalProteinG)) {
    return emptyResult({
      status: 'invalid',
      warnings: ['總蛋白質數值無效，請檢查輸入。'],
      effectiveTotalHKD,
      isLiquid,
    });
  }

  const hkdPerGramProtein = effectiveTotalHKD / totalProteinG;
  const hkdPer25gProtein = hkdPerGramProtein * 25;
  const hkdPerServing = totalServings && totalServings > 0 ? effectiveTotalHKD / totalServings : null;

  let proteinCalorieRatioPercent: number | null = null;
  let proteinPer100Kcal: number | null = null;
  let calorieVerdict: CalorieVerdict | null = null;

  if (isPositiveFinite(input.calories)) {
    const rawRatio = ((input.proteinAmount * 4) / input.calories) * 100;
    proteinCalorieRatioPercent = Math.min(100, rawRatio);
    proteinPer100Kcal = (input.proteinAmount / input.calories) * 100;
    if (proteinCalorieRatioPercent >= 70) {
      calorieVerdict = 'lean';
    } else if (proteinCalorieRatioPercent >= 45) {
      calorieVerdict = 'balanced';
    } else {
      calorieVerdict = 'calorie_dense';
    }
  }

  const warnings: string[] = [];
  let status: 'ready' | 'invalid' = 'ready';

  if (purityPercent !== null && purityPercent > 100.5) {
    status = 'invalid';
    warnings.push('蛋白質純度超過 100%，請核對淨重單位、份數或蛋白質克數。');
  } else if (purityPercent !== null && purityPercent < 50 && input.category !== 'food') {
    warnings.push('純度低於 50%，含較多碳水、調味或填充物。');
  }

  return {
    status,
    warnings,
    effectiveTotalHKD,
    isLiquid,
    totalProteinG,
    totalServings,
    inferredServingWeightG,
    inferredServingsFromWeight,
    inferredServingWeightFromNet,
    inferredProteinPerServingG,
    inferredProteinPer100G,
    hkdPerGramProtein,
    hkdPer25gProtein,
    hkdPerServing,
    purityPercent,
    proteinPer100ml,
    proteinCalorieRatioPercent,
    proteinPer100Kcal,
    calorieVerdict,
  };
}
