import { useCallback, useEffect, useState } from 'react';
import type {
  BackupPayload,
  CalculationInput,
  CategoryThresholds,
  CompareItem,
  FxRates,
  ProductCategory,
} from '../types/protein';
import { CATEGORY_META } from '../data/hkBenchmarks';
import { DEFAULT_FX_RATES } from '../lib/units';
import { buildDefaultCompareName, MAX_COMPARE_ITEMS } from '../lib/compare';

const STORAGE_KEYS = {
  fx: 'protein_cp_hk_v2_fx',
  thresholds: 'protein_cp_hk_v2_thresholds',
  compare: 'protein_cp_hk_v2_compare',
} as const;

function safeLoad<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function loadCompareItems(): CompareItem[] {
  const loaded = safeLoad<unknown>(STORAGE_KEYS.compare, []);
  if (!Array.isArray(loaded)) return [];
  return loaded
    .filter(
      (item): item is CompareItem =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as CompareItem).id === 'string' &&
        typeof (item as CompareItem).name === 'string' &&
        typeof (item as CompareItem).addedAt === 'number' &&
        Boolean((item as CompareItem).input) &&
        typeof (item as CompareItem).input === 'object'
    )
    .slice(0, MAX_COMPARE_ITEMS);
}

function createCompareId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `cmp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function useAppStorage() {
  const [fxRates, setFxRatesState] = useState<FxRates>(() => ({
    ...DEFAULT_FX_RATES,
    ...safeLoad<Partial<FxRates>>(STORAGE_KEYS.fx, {}),
    HKD: 1,
  }));
  const [customThresholds, setCustomThresholdsState] = useState<
    Partial<Record<ProductCategory, CategoryThresholds>>
  >(() => safeLoad(STORAGE_KEYS.thresholds, {}));
  const [compareItems, setCompareItemsState] = useState<CompareItem[]>(() => loadCompareItems());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.fx, JSON.stringify(fxRates));
    } catch {
      // Ignore storage quota errors
    }
  }, [fxRates]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.thresholds, JSON.stringify(customThresholds));
    } catch {
      // Ignore storage quota errors
    }
  }, [customThresholds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.compare, JSON.stringify(compareItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [compareItems]);

  const getThresholds = useCallback(
    (category: ProductCategory): CategoryThresholds =>
      customThresholds[category] ?? CATEGORY_META[category].defaultThresholds,
    [customThresholds]
  );

  const setFxRates = useCallback((next: FxRates) => {
    setFxRatesState({ ...next, HKD: 1 });
  }, []);

  const resetFxRates = useCallback(() => {
    setFxRatesState({ ...DEFAULT_FX_RATES });
  }, []);

  const setCategoryThresholds = useCallback(
    (category: ProductCategory, thresholds: CategoryThresholds) => {
      setCustomThresholdsState((prev) => ({
        ...prev,
        [category]: thresholds,
      }));
    },
    []
  );

  const resetCategoryThresholds = useCallback((category: ProductCategory) => {
    setCustomThresholdsState((prev) => {
      const next = { ...prev };
      delete next[category];
      return next;
    });
  }, []);

  const importBackup = useCallback((payload: BackupPayload) => {
    setFxRatesState({ ...DEFAULT_FX_RATES, ...payload.fxRates, HKD: 1 });
    setCustomThresholdsState(payload.customThresholds);
  }, []);

  const addCompareItem = useCallback(
    (
      input: CalculationInput,
      customName?: string
    ): { added: boolean; reason?: 'full'; item?: CompareItem } => {
      if (compareItems.length >= MAX_COMPARE_ITEMS) {
        return { added: false, reason: 'full' };
      }
      const nextItem: CompareItem = {
        id: createCompareId(),
        name: customName?.trim() || buildDefaultCompareName(input),
        addedAt: Date.now(),
        input: { ...input },
      };
      setCompareItemsState((prev) => {
        if (prev.length >= MAX_COMPARE_ITEMS) return prev;
        return [nextItem, ...prev];
      });
      return { added: true, item: nextItem };
    },
    [compareItems.length]
  );

  const renameCompareItem = useCallback((id: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setCompareItemsState((prev) =>
      prev.map((item) => (item.id === id ? { ...item, name: trimmed } : item))
    );
  }, []);

  const removeCompareItem = useCallback((id: string) => {
    setCompareItemsState((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearCompareItems = useCallback(() => {
    setCompareItemsState([]);
  }, []);

  return {
    fxRates,
    customThresholds,
    compareItems,
    getThresholds,
    setFxRates,
    resetFxRates,
    setCategoryThresholds,
    resetCategoryThresholds,
    importBackup,
    addCompareItem,
    renameCompareItem,
    removeCompareItem,
    clearCompareItems,
  };
}
