import type {
  CalculationInput,
  CategoryThresholds,
  CompareItem,
  CompareSortMode,
  CompareSummary,
  EvaluatedCompareItem,
  FxRates,
  ProductCategory,
} from '../types/protein';
import { CATEGORY_META, evaluateBenchmark } from '../data/hkBenchmarks';
import { calculateProteinMetrics } from './calculator';
import { CURRENCY_LABELS } from './units';

export const MAX_COMPARE_ITEMS = 6;

export function buildDefaultCompareName(input: CalculationInput): string {
  const catLabel = CATEGORY_META[input.category].shortLabel;
  if (input.price !== null && Number.isFinite(input.price) && input.price > 0) {
    const symbol = CURRENCY_LABELS[input.currency];
    const formattedPrice = Number.isInteger(input.price)
      ? String(input.price)
      : input.price.toFixed(1);
    return `${catLabel} · ${symbol}${formattedPrice}`;
  }
  return catLabel;
}

export function evaluateCompareItems(
  items: CompareItem[],
  fxRates: FxRates,
  getThresholds: (category: ProductCategory) => CategoryThresholds,
  sortBy: CompareSortMode = 'cheapest'
): CompareSummary {
  const base: EvaluatedCompareItem[] = items.map((item) => {
    const result = calculateProteinMetrics(item.input, fxRates);
    const thresholds = getThresholds(item.input.category);
    const evaluation =
      result.status === 'ready' && result.hkdPerGramProtein !== null
        ? evaluateBenchmark(result.hkdPerGramProtein, thresholds)
        : null;

    return {
      item,
      result,
      evaluation,
      rank: null,
      diffPercentFromBest: null,
      isCheapest: false,
      isHighestPurity: false,
      isLeanest: false,
    };
  });

  const readyItems = base.filter(
    (entry) => entry.result.status === 'ready' && entry.result.hkdPerGramProtein !== null
  );

  const byPrice = [...readyItems].sort(
    (a, b) => (a.result.hkdPerGramProtein ?? Infinity) - (b.result.hkdPerGramProtein ?? Infinity)
  );

  byPrice.forEach((entry, idx) => {
    entry.rank = idx + 1;
  });

  const bestItem = byPrice.length > 0 ? byPrice[0] : null;
  const worstItem = byPrice.length > 1 ? byPrice[byPrice.length - 1] : null;
  const bestPrice = bestItem?.result.hkdPerGramProtein ?? null;
  const worstPrice = worstItem?.result.hkdPerGramProtein ?? null;

  if (bestPrice !== null && bestPrice > 0) {
    for (const entry of readyItems) {
      const price = entry.result.hkdPerGramProtein!;
      entry.diffPercentFromBest = ((price - bestPrice) / bestPrice) * 100;
    }
  }

  // Only award winner badges when at least 2 valid comparable items exist
  if (byPrice.length >= 2 && bestItem) {
    bestItem.isCheapest = true;
  }

  const solidWithPurity = readyItems.filter(
    (entry) => !entry.result.isLiquid && entry.result.purityPercent !== null
  );
  if (solidWithPurity.length >= 2) {
    const highestPurity = solidWithPurity.reduce((max, curr) =>
      (curr.result.purityPercent ?? -1) > (max.result.purityPercent ?? -1) ? curr : max
    );
    highestPurity.isHighestPurity = true;
  }

  const withCalories = readyItems.filter(
    (entry) => entry.result.proteinCalorieRatioPercent !== null
  );
  if (withCalories.length >= 2) {
    const leanest = withCalories.reduce((max, curr) =>
      (curr.result.proteinCalorieRatioPercent ?? -1) >
      (max.result.proteinCalorieRatioPercent ?? -1)
        ? curr
        : max
    );
    leanest.isLeanest = true;
  }

  const savingsPerKgProteinHKD =
    bestPrice !== null && worstPrice !== null && worstPrice > bestPrice
      ? (worstPrice - bestPrice) * 1000
      : null;

  const evaluated =
    sortBy === 'cheapest'
      ? [...base].sort((a, b) => {
          const rankA = a.rank ?? Number.MAX_SAFE_INTEGER;
          const rankB = b.rank ?? Number.MAX_SAFE_INTEGER;
          if (rankA !== rankB) return rankA - rankB;
          return b.item.addedAt - a.item.addedAt;
        })
      : [...base].sort((a, b) => b.item.addedAt - a.item.addedAt);

  return {
    evaluated,
    bestItem,
    worstItem,
    savingsPerKgProteinHKD,
  };
}
