import { Eraser, FlaskConical, Info, RotateCcw } from 'lucide-react';
import type {
  CalculationInput,
  CalculationResult,
  CurrencyCode,
  WeightUnit,
} from '../types/protein';
import type { FormStringState } from '../hooks/useCalculatorState';
import { CURRENCY_OPTIONS, WEIGHT_UNITS, isLiquidUnit } from '../lib/units';

export interface CalculatorFormProps {
  readonly input: CalculationInput;
  readonly raw: FormStringState;
  readonly result: CalculationResult;
  readonly hasAnyInput: boolean;
  readonly onCurrencyChange: (currency: CurrencyCode) => void;
  readonly onWeightUnitChange: (unit: WeightUnit) => void;
  readonly onRawChange: (field: keyof FormStringState, value: string) => void;
  readonly onProteinPerServingChange: (value: string) => void;
  readonly onProteinPer100Change: (value: string) => void;
  readonly onClear: () => void;
  readonly onResetDefault: () => void;
}

export function CalculatorForm({
  input,
  raw,
  result,
  hasAnyInput,
  onCurrencyChange,
  onWeightUnitChange,
  onRawChange,
  onProteinPerServingChange,
  onProteinPer100Change,
  onClear,
  onResetDefault,
}: CalculatorFormProps) {
  const isLiquid = isLiquidUnit(input.netWeightUnit);
  const isServingActive = input.proteinBasis === 'per_serving';
  const isPer100Active = input.proteinBasis === 'per_100';

  const inferredPer100Placeholder =
    isServingActive && result.inferredProteinPer100G !== null
      ? `≈ ${result.inferredProteinPer100G.toFixed(1)}`
      : '自動推算';

  const inferredPerServingPlaceholder =
    isPer100Active && result.inferredProteinPerServingG !== null
      ? `≈ ${result.inferredProteinPerServingG.toFixed(1)}`
      : '自動推算';

  const inferredServingsPlaceholder =
    result.inferredServingsFromWeight && result.totalServings !== null
      ? `≈ ${Number(result.totalServings.toFixed(1))}`
      : '例如 68';

  const inferredServingWeightPlaceholder =
    result.inferredServingWeightFromNet && result.inferredServingWeightG !== null
      ? `≈ ${result.inferredServingWeightG.toFixed(1)}`
      : '選填';

  return (
    <section
      aria-label="包裝與營養標籤輸入"
      className="bg-surface border border-border-subtle rounded-2xl px-3.5 mob-card-pad lg:p-4 shadow-card mob-form-stack lg:space-y-3"
    >
      {/* Card Header with Quick Clear / Sample Restore */}
      <div className="flex items-center justify-between gap-2 pb-1 border-b border-border-subtle/70">
        <div className="flex items-center gap-1.5 lg:gap-2">
          <FlaskConical className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-brand" strokeWidth={2} />
          <h2 className="text-[13px] lg:text-sm font-bold text-ink tracking-[-0.01em]">
            包裝與營養標籤
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          {!hasAnyInput && (
            <button
              type="button"
              onClick={onResetDefault}
              className="h-6 lg:h-7 px-2 lg:px-2.5 rounded-lg bg-brand-soft text-brand text-[11px] lg:text-xs font-semibold flex items-center gap-1 hover:bg-brand-soft/80 transition-colors active:scale-[0.98]"
            >
              <RotateCcw className="w-3 h-3" strokeWidth={2.2} />
              載入範例
            </button>
          )}
          <button
            type="button"
            disabled={!hasAnyInput}
            onClick={onClear}
            className={`h-6 lg:h-7 px-2 lg:px-2.5 rounded-lg text-[11px] lg:text-xs font-semibold flex items-center gap-1 transition-colors ${
              hasAnyInput
                ? 'text-ink-secondary hover:text-ink hover:bg-surface-subtle active:scale-[0.98]'
                : 'text-ink-muted/60 cursor-not-allowed'
            }`}
          >
            <Eraser className="w-3 h-3 lg:w-3.5 lg:h-3.5" strokeWidth={2} />
            清空
          </button>
        </div>
      </div>

      {/* Row 1: Price + Inline Currency */}
      <div>
        <label
          htmlFor="price-input"
          className="block text-[11px] lg:text-xs leading-tight font-semibold text-ink-secondary mb-1 lg:mb-1.5"
        >
          入手售價
        </label>
        <div className="flex items-center mob-input-h lg:h-11 rounded-xl bg-surface-subtle border border-transparent focus-within:border-brand focus-within:bg-surface transition-colors">
          <select
            aria-label="貨幣"
            value={input.currency}
            onChange={(e) => onCurrencyChange(e.target.value as CurrencyCode)}
            className="py-1 pl-2.5 lg:pl-3 pr-1.5 lg:pr-2 bg-transparent text-xs font-mono font-bold text-ink border-0 focus:outline-none cursor-pointer shrink-0"
          >
            {CURRENCY_OPTIONS.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
          <span className="h-4 lg:h-5 w-px bg-border-strong" aria-hidden="true" />
          <input
            id="price-input"
            type="text"
            inputMode="decimal"
            value={raw.price}
            onChange={(e) => onRawChange('price', e.target.value)}
            placeholder="例如 459"
            className="flex-1 h-full px-2.5 lg:px-3 bg-transparent text-[15px] lg:text-base font-mono font-bold text-ink tabular-nums focus:outline-none"
          />
        </div>
      </div>

      {/* Row 2: Total Servings | Net Weight + Unit */}
      <div className="grid grid-cols-2 gap-2.5 lg:gap-3">
        <div>
          <label
            htmlFor="servings-input"
            className="block text-[11px] lg:text-xs leading-tight font-semibold text-ink-secondary mb-1 lg:mb-1.5"
          >
            總份數
          </label>
          <div className="relative">
            <input
              id="servings-input"
              type="text"
              inputMode="decimal"
              value={raw.servingsPerPack}
              onChange={(e) => onRawChange('servingsPerPack', e.target.value)}
              placeholder={inferredServingsPlaceholder}
              className="w-full mob-input-h lg:h-11 pl-2.5 lg:pl-3 pr-7 lg:pr-8 rounded-xl bg-surface-subtle text-sm font-mono font-bold text-ink tabular-nums border border-transparent focus:border-brand focus:bg-surface focus:outline-none transition-colors"
            />
            <span className="absolute right-2.5 lg:right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-ink-secondary pointer-events-none">
              份
            </span>
          </div>
        </div>

        <div>
          <label
            htmlFor="weight-input"
            className="block text-[11px] lg:text-xs leading-tight font-semibold text-ink-secondary mb-1 lg:mb-1.5"
          >
            淨重 / 容量
          </label>
          <div className="flex items-center mob-input-h lg:h-11 rounded-xl bg-surface-subtle border border-transparent focus-within:border-brand focus-within:bg-surface transition-colors">
            <input
              id="weight-input"
              type="text"
              inputMode="decimal"
              value={raw.netWeightPerPack}
              onChange={(e) => onRawChange('netWeightPerPack', e.target.value)}
              placeholder={isLiquid ? '1' : '5'}
              className="w-full min-w-0 h-full pl-2.5 lg:pl-3 pr-1 bg-transparent text-sm font-mono font-bold text-ink tabular-nums focus:outline-none"
            />
            <select
              aria-label="重量或容量單位"
              value={input.netWeightUnit}
              onChange={(e) => onWeightUnitChange(e.target.value as WeightUnit)}
              className="py-1 pl-1 pr-2 lg:pr-2.5 bg-transparent text-xs font-mono font-bold text-ink border-0 focus:outline-none shrink-0 cursor-pointer"
            >
              {WEIGHT_UNITS.map((u) => (
                <option key={u.value} value={u.value}>
                  {u.value}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Row 3: Dual Bidirectional Protein Inputs */}
      <div className="grid grid-cols-2 gap-2.5 lg:gap-3">
        <div>
          <label
            htmlFor="protein-serving-input"
            className="flex items-center justify-between text-[11px] lg:text-xs leading-tight font-semibold text-ink-secondary mb-1 lg:mb-1.5"
          >
            <span className="flex items-center gap-1.5">
              {isServingActive && raw.proteinPerServing !== '' && (
                <span className="w-1.5 h-1.5 rounded-full bg-brand" aria-label="目前計算基準" />
              )}
              <span>每份蛋白</span>
            </span>
            <span className="text-[10px] font-medium text-ink-muted">
              {isServingActive && raw.proteinPerServing !== '' ? '主要輸入' : '自動推算'}
            </span>
          </label>
          <div className="relative">
            <input
              id="protein-serving-input"
              type="text"
              inputMode="decimal"
              value={raw.proteinPerServing}
              onChange={(e) => onProteinPerServingChange(e.target.value)}
              placeholder={inferredPerServingPlaceholder}
              className={`w-full mob-input-h lg:h-11 pl-2.5 lg:pl-3 pr-7 lg:pr-8 rounded-xl text-sm font-mono font-bold text-ink tabular-nums border focus:border-brand focus:bg-surface focus:outline-none transition-colors ${
                isServingActive && raw.proteinPerServing !== ''
                  ? 'bg-surface border-brand/60'
                  : 'bg-surface-subtle border-transparent'
              }`}
            />
            <span className="absolute right-2.5 lg:right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono font-medium text-ink-secondary pointer-events-none">
              g
            </span>
          </div>
        </div>

        <div>
          <label
            htmlFor="protein-100-input"
            className="flex items-center justify-between text-[11px] lg:text-xs leading-tight font-semibold text-ink-secondary mb-1 lg:mb-1.5"
          >
            <span className="flex items-center gap-1.5">
              {isPer100Active && raw.proteinPer100 !== '' && (
                <span className="w-1.5 h-1.5 rounded-full bg-brand" aria-label="目前計算基準" />
              )}
              <span>每 100{isLiquid ? 'ml' : 'g'} 蛋白</span>
            </span>
            <span className="text-[10px] font-medium text-ink-muted">
              {isPer100Active && raw.proteinPer100 !== '' ? '主要輸入' : '自動推算'}
            </span>
          </label>
          <div className="relative">
            <input
              id="protein-100-input"
              type="text"
              inputMode="decimal"
              value={raw.proteinPer100}
              onChange={(e) => onProteinPer100Change(e.target.value)}
              placeholder={inferredPer100Placeholder}
              className={`w-full mob-input-h lg:h-11 pl-2.5 lg:pl-3 pr-7 lg:pr-8 rounded-xl text-sm font-mono font-bold text-ink tabular-nums border focus:border-brand focus:bg-surface focus:outline-none transition-colors ${
                isPer100Active && raw.proteinPer100 !== ''
                  ? 'bg-surface border-brand/60'
                  : 'bg-surface-subtle border-transparent'
              }`}
            />
            <span className="absolute right-2.5 lg:right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono font-medium text-ink-secondary pointer-events-none">
              g
            </span>
          </div>
        </div>
      </div>

      {/* Row 4: Serving Size | Calories (Follows Active Basis) */}
      <div className="grid grid-cols-2 gap-2.5 lg:gap-3">
        <div>
          <label
            htmlFor="serving-weight-input"
            className="flex items-center justify-between text-[11px] lg:text-xs leading-tight font-semibold text-ink-secondary mb-1 lg:mb-1.5"
          >
            <span>每份{isLiquid ? '容量' : '克數'}</span>
            {result.inferredServingWeightFromNet && raw.servingWeightG === '' && (
              <span className="text-[10px] font-medium text-ink-muted">自動推算</span>
            )}
          </label>
          <div className="relative">
            <input
              id="serving-weight-input"
              type="text"
              inputMode="decimal"
              value={raw.servingWeightG}
              onChange={(e) => onRawChange('servingWeightG', e.target.value)}
              placeholder={inferredServingWeightPlaceholder}
              className="w-full mob-input-h lg:h-11 pl-2.5 lg:pl-3 pr-8 lg:pr-9 rounded-xl bg-surface-subtle text-sm font-mono font-bold text-ink tabular-nums border border-transparent focus:border-brand focus:bg-surface focus:outline-none transition-colors"
            />
            <span className="absolute right-2.5 lg:right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono font-medium text-ink-secondary pointer-events-none">
              {isLiquid ? 'ml' : 'g'}
            </span>
          </div>
        </div>

        <div>
          <label
            htmlFor="calories-input"
            className="block text-[11px] lg:text-xs leading-tight font-semibold text-ink-secondary mb-1 lg:mb-1.5"
          >
            {isServingActive ? '每份熱量' : `每 100${isLiquid ? 'ml' : 'g'} 熱量`}
          </label>
          <div className="relative">
            <input
              id="calories-input"
              type="text"
              inputMode="decimal"
              value={raw.calories}
              onChange={(e) => onRawChange('calories', e.target.value)}
              placeholder="選填"
              className="w-full mob-input-h lg:h-11 pl-2.5 lg:pl-3 pr-10 lg:pr-11 rounded-xl bg-surface-subtle text-sm font-mono font-bold text-ink tabular-nums border border-transparent focus:border-brand focus:bg-surface focus:outline-none transition-colors"
            />
            <span className="absolute right-2.5 lg:right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono font-medium text-ink-secondary pointer-events-none">
              kcal
            </span>
          </div>
        </div>
      </div>

      {/* Subtle Food Canned Drained-Weight Tip */}
      {input.category === 'food' && !isLiquid && (
        <p className="flex items-center gap-1.5 rounded-xl bg-surface-subtle/70 px-3 py-2 text-[11px] font-medium text-ink-secondary">
          <Info className="w-3.5 h-3.5 shrink-0 text-brand" strokeWidth={2} />
          罐頭（如水浸吞拿魚）請按營養標籤填寫「瀝乾後固體重」
        </p>
      )}
    </section>
  );
}
