import { useCallback, useMemo, useState } from 'react';
import type {
  CalculationInput,
  CategoryThresholds,
  CurrencyCode,
  FxRates,
  ProductCategory,
  ProteinBasis,
  WeightUnit,
} from '../types/protein';
import { evaluateBenchmark } from '../data/hkBenchmarks';
import { calculateProteinMetrics } from '../lib/calculator';

export interface FormStringState {
  price: string;
  servingsPerPack: string;
  netWeightPerPack: string;
  proteinPerServing: string;
  proteinPer100: string;
  servingWeightG: string;
  calories: string;
}

export const INITIAL_RAW: FormStringState = {
  price: '459',
  servingsPerPack: '68',
  netWeightPerPack: '5',
  proteinPerServing: '24',
  proteinPer100: '',
  servingWeightG: '',
  calories: '130',
};

export const EMPTY_RAW: FormStringState = {
  price: '',
  servingsPerPack: '',
  netWeightPerPack: '',
  proteinPerServing: '',
  proteinPer100: '',
  servingWeightG: '',
  calories: '',
};

function parseOptionalNumber(raw: string): number | null {
  const cleaned = raw.trim().replace(/,/g, '');
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function inputToRaw(input: CalculationInput): FormStringState {
  return {
    price: input.price !== null ? String(input.price) : '',
    servingsPerPack: input.servingsPerPack !== null ? String(input.servingsPerPack) : '',
    netWeightPerPack: input.netWeightPerPack !== null ? String(input.netWeightPerPack) : '',
    proteinPerServing:
      input.proteinBasis === 'per_serving' && input.proteinAmount !== null
        ? String(input.proteinAmount)
        : '',
    proteinPer100:
      input.proteinBasis === 'per_100' && input.proteinAmount !== null
        ? String(input.proteinAmount)
        : '',
    servingWeightG: input.servingWeightG !== null ? String(input.servingWeightG) : '',
    calories: input.calories !== null ? String(input.calories) : '',
  };
}

export function useCalculatorState(
  fxRates: FxRates,
  getThresholds: (category: ProductCategory) => CategoryThresholds
) {
  const [category, setCategory] = useState<ProductCategory>('wpc');
  const [currency, setCurrency] = useState<CurrencyCode>('HKD');
  const [proteinBasis, setProteinBasis] = useState<ProteinBasis>('per_serving');
  const [netWeightUnit, setNetWeightUnit] = useState<WeightUnit>('lb');
  const [raw, setRaw] = useState<FormStringState>(INITIAL_RAW);

  const calculationInput: CalculationInput = useMemo(
    () => ({
      category,
      price: parseOptionalNumber(raw.price),
      currency,
      proteinBasis,
      proteinAmount:
        proteinBasis === 'per_serving'
          ? parseOptionalNumber(raw.proteinPerServing)
          : parseOptionalNumber(raw.proteinPer100),
      servingsPerPack: parseOptionalNumber(raw.servingsPerPack),
      netWeightPerPack: parseOptionalNumber(raw.netWeightPerPack),
      netWeightUnit,
      servingWeightG: parseOptionalNumber(raw.servingWeightG),
      calories: parseOptionalNumber(raw.calories),
    }),
    [raw, category, currency, proteinBasis, netWeightUnit]
  );

  const result = useMemo(
    () => calculateProteinMetrics(calculationInput, fxRates),
    [calculationInput, fxRates]
  );

  const thresholds = getThresholds(category);

  const evaluation = useMemo(() => {
    if (result.status !== 'ready' || result.hkdPerGramProtein === null) return null;
    return evaluateBenchmark(result.hkdPerGramProtein, thresholds);
  }, [result, thresholds]);

  const hasAnyInput = useMemo(
    () => Object.values(raw).some((val) => val.trim() !== ''),
    [raw]
  );

  const handleRawChange = useCallback((field: keyof FormStringState, value: string) => {
    setRaw((prev) => ({ ...prev, [field]: value }));
  }, []);

  const handleProteinPerServingChange = useCallback((value: string) => {
    if (value.trim() !== '') {
      setProteinBasis('per_serving');
      setRaw((prev) => ({ ...prev, proteinPerServing: value, proteinPer100: '' }));
    } else {
      setRaw((prev) => ({ ...prev, proteinPerServing: '' }));
    }
  }, []);

  const handleProteinPer100Change = useCallback((value: string) => {
    if (value.trim() !== '') {
      setProteinBasis('per_100');
      setRaw((prev) => ({ ...prev, proteinPer100: value, proteinPerServing: '' }));
    } else {
      setRaw((prev) => ({ ...prev, proteinPer100: '' }));
    }
  }, []);

  const handleCategoryChange = useCallback(
    (next: ProductCategory) => {
      setCategory(next);
      if (next === 'food' && netWeightUnit === 'lb') {
        setNetWeightUnit('g');
      }
    },
    [netWeightUnit]
  );

  const clearForm = useCallback(() => {
    setRaw(EMPTY_RAW);
  }, []);

  const resetToDefault = useCallback(() => {
    setCategory('wpc');
    setCurrency('HKD');
    setProteinBasis('per_serving');
    setNetWeightUnit('lb');
    setRaw(INITIAL_RAW);
  }, []);

  const loadInput = useCallback((nextInput: CalculationInput) => {
    setCategory(nextInput.category);
    setCurrency(nextInput.currency);
    setProteinBasis(nextInput.proteinBasis);
    setNetWeightUnit(nextInput.netWeightUnit);
    setRaw(inputToRaw(nextInput));
  }, []);

  return {
    category,
    currency,
    proteinBasis,
    netWeightUnit,
    raw,
    calculationInput,
    result,
    thresholds,
    evaluation,
    hasAnyInput,
    setCurrency,
    setNetWeightUnit,
    handleRawChange,
    handleProteinPerServingChange,
    handleProteinPer100Change,
    handleCategoryChange,
    clearForm,
    resetToDefault,
    loadInput,
  };
}
