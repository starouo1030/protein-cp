import type {
  BackupPayload,
  CategoryThresholds,
  CurrencyCode,
  FxRates,
  ProductCategory,
} from '../types/protein';
import { CATEGORY_ORDER } from '../data/hkBenchmarks';
import { CURRENCY_OPTIONS, DEFAULT_FX_RATES } from './units';

const VALID_CATEGORIES = new Set<string>(CATEGORY_ORDER);

function isPositiveNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0;
}

function isValidThresholds(obj: unknown): obj is CategoryThresholds {
  if (!obj || typeof obj !== 'object') return false;
  const t = obj as Record<string, unknown>;
  return (
    isPositiveNumber(t.bestMax) &&
    isPositiveNumber(t.cheapMax) &&
    isPositiveNumber(t.averageMax) &&
    isPositiveNumber(t.expensiveMax) &&
    isPositiveNumber(t.median) &&
    t.bestMax < t.cheapMax &&
    t.cheapMax < t.averageMax &&
    t.averageMax < t.expensiveMax
  );
}

export function createBackupPayload(
  customThresholds: Partial<Record<ProductCategory, CategoryThresholds>>,
  fxRates: FxRates
): BackupPayload {
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    customThresholds,
    fxRates,
  };
}

export function parseAndValidateBackup(
  rawJson: string
): { ok: true; data: BackupPayload } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson.trim());
  } catch {
    return { ok: false, error: 'JSON 格式無效，請確認貼上的設定內容完整無缺。' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: '備份檔結構不正確。' };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.version !== 1 && obj.version !== 2) {
    return { ok: false, error: '不支援的備份版本。' };
  }

  const customThresholds: Partial<Record<ProductCategory, CategoryThresholds>> = {};
  if (obj.customThresholds && typeof obj.customThresholds === 'object') {
    for (const [key, val] of Object.entries(obj.customThresholds as Record<string, unknown>)) {
      if (VALID_CATEGORIES.has(key) && isValidThresholds(val)) {
        customThresholds[key as ProductCategory] = val;
      }
    }
  }

  const fxRates: FxRates = { ...DEFAULT_FX_RATES };
  if (obj.fxRates && typeof obj.fxRates === 'object') {
    const rawFx = obj.fxRates as Record<string, unknown>;
    for (const code of CURRENCY_OPTIONS) {
      if (code === 'HKD') {
        fxRates.HKD = 1;
      } else if (isPositiveNumber(rawFx[code])) {
        fxRates[code as CurrencyCode] = rawFx[code] as number;
      }
    }
  }

  return {
    ok: true,
    data: {
      version: 2,
      exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
      customThresholds,
      fxRates,
    },
  };
}
