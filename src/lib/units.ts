import type { CurrencyCode, FxRates, WeightUnit } from '../types/protein';

export const DEFAULT_FX_RATES: FxRates = {
  HKD: 1,
  USD: 7.78,
  GBP: 9.95,
  TWD: 0.24,
  JPY: 0.051,
};

export const CURRENCY_LABELS: Record<CurrencyCode, string> = {
  HKD: 'HK$',
  USD: 'US$',
  GBP: '£',
  TWD: 'NT$',
  JPY: '¥',
};

export const CURRENCY_OPTIONS: CurrencyCode[] = ['HKD', 'USD', 'GBP', 'TWD', 'JPY'];

export const WEIGHT_UNITS: { value: WeightUnit; label: string; isLiquid: boolean }[] = [
  { value: 'g', label: 'g (克)', isLiquid: false },
  { value: 'kg', label: 'kg (公斤)', isLiquid: false },
  { value: 'lb', label: 'lb (磅)', isLiquid: false },
  { value: 'oz', label: 'oz (安士)', isLiquid: false },
  { value: 'ml', label: 'ml (毫升)', isLiquid: true },
  { value: 'L', label: 'L (公升)', isLiquid: true },
];

export function isLiquidUnit(unit: WeightUnit): boolean {
  return unit === 'ml' || unit === 'L';
}

/**
 * Converts a weight or volume value to base grams (for solids) or base milliliters (for liquids).
 */
export function toBaseAmount(value: number, unit: WeightUnit): number {
  switch (unit) {
    case 'g':
      return value;
    case 'kg':
      return value * 1000;
    case 'lb':
      return value * 453.59237;
    case 'oz':
      return value * 28.349523;
    case 'ml':
      return value;
    case 'L':
      return value * 1000;
  }
}

export function formatHKD(value: number, decimals = 2): string {
  return `HK$${value.toFixed(decimals)}`;
}

export function formatGrams(value: number): string {
  if (value >= 1000) {
    return `${Math.round(value).toLocaleString('en-US')} g`;
  }
  return `${Number(value.toFixed(1))} g`;
}
