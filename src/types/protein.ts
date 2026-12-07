export type ProductCategory = 'wpc' | 'wpi' | 'egg_white' | 'plant' | 'food';

export type ProteinBasis = 'per_serving' | 'per_100';

export type WeightUnit = 'g' | 'kg' | 'lb' | 'oz' | 'ml' | 'L';

export type CurrencyCode = 'HKD' | 'USD' | 'GBP' | 'TWD' | 'JPY';

export type RatingTier = 'best' | 'cheap' | 'average' | 'expensive' | 'overpriced';

export type CalorieVerdict = 'lean' | 'balanced' | 'calorie_dense';

export type AppTab = 'calculator' | 'compare' | 'benchmarks' | 'settings';

export type CompareSortMode = 'cheapest' | 'recent';

export interface CategoryThresholds {
  bestMax: number;
  cheapMax: number;
  averageMax: number;
  expensiveMax: number;
  median: number;
}

export type FxRates = Record<CurrencyCode, number>;

export interface CalculationInput {
  category: ProductCategory;
  price: number | null;
  currency: CurrencyCode;
  proteinBasis: ProteinBasis;
  /** Grams of protein per serving (if per_serving) or per 100g/ml (if per_100) */
  proteinAmount: number | null;
  servingsPerPack: number | null;
  netWeightPerPack: number | null;
  netWeightUnit: WeightUnit;
  servingWeightG: number | null;
  /** Calories (kcal) matching `proteinBasis` (per serving or per 100g/ml) */
  calories: number | null;
}

export interface CalculationResult {
  status: 'ready' | 'incomplete' | 'invalid';
  missingHint?: string;
  warnings: string[];
  effectiveTotalHKD: number;
  isLiquid: boolean;
  totalProteinG: number | null;
  totalServings: number | null;
  inferredServingWeightG: number | null;
  inferredServingsFromWeight: boolean;
  inferredServingWeightFromNet: boolean;
  inferredProteinPerServingG: number | null;
  inferredProteinPer100G: number | null;
  hkdPerGramProtein: number | null;
  hkdPer25gProtein: number | null;
  hkdPerServing: number | null;
  /** Strictly null when `isLiquid === true` */
  purityPercent: number | null;
  /** Only set when `isLiquid === true` */
  proteinPer100ml: number | null;
  proteinCalorieRatioPercent: number | null;
  proteinPer100Kcal: number | null;
  calorieVerdict: CalorieVerdict | null;
}

export interface BackupPayload {
  version: 2;
  exportedAt: string;
  customThresholds: Partial<Record<ProductCategory, CategoryThresholds>>;
  fxRates: FxRates;
}

export interface BenchmarkEvaluation {
  tier: RatingTier;
  label: string;
  color: string;
  bgColor: string;
  diffPercentFromMedian: number;
  scalePositionPercent: number;
}

export interface BenchmarkProduct {
  id: string;
  name: string;
  category: ProductCategory;
  channel: string;
  specLabel: string;
  note?: string;
  presetInput: CalculationInput;
}

export interface CompareItem {
  id: string;
  name: string;
  addedAt: number;
  input: CalculationInput;
}

export interface EvaluatedCompareItem {
  item: CompareItem;
  result: CalculationResult;
  evaluation: BenchmarkEvaluation | null;
  rank: number | null;
  diffPercentFromBest: number | null;
  isCheapest: boolean;
  isHighestPurity: boolean;
  isLeanest: boolean;
}

export interface CompareSummary {
  evaluated: EvaluatedCompareItem[];
  bestItem: EvaluatedCompareItem | null;
  worstItem: EvaluatedCompareItem | null;
  savingsPerKgProteinHKD: number | null;
}
