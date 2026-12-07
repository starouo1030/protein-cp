import { useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Check, Plus, Scale } from 'lucide-react';
import type {
  BenchmarkEvaluation,
  CalculationInput,
  CalculationResult,
  CategoryThresholds,
} from '../types/protein';
import { CALORIE_VERDICT_META, CATEGORY_META } from '../data/hkBenchmarks';
import { formatGrams, formatHKD } from '../lib/units';
import { RatingScaleBar } from './RatingScaleBar';

export interface ResultWarningBannerProps {
  readonly status: CalculationResult['status'];
  readonly warnings: readonly string[];
  readonly className?: string;
}

export function ResultWarningBanner({
  status,
  warnings,
  className = '',
}: ResultWarningBannerProps) {
  if (warnings.length === 0) return null;

  return (
    <div
      role="status"
      data-testid="purity-warning-banner"
      className={`flex items-center gap-1.5 lg:gap-2 rounded-xl px-2.5 py-1.5 lg:px-3 lg:py-2 text-[11px] lg:text-xs leading-tight font-medium ${
        status === 'invalid'
          ? 'bg-tier-overpriced-bg text-tier-overpriced border border-tier-overpriced/25'
          : 'bg-tier-expensive-bg text-tier-expensive border border-tier-expensive/25'
      } ${className}`}
    >
      <AlertTriangle className="w-3.5 h-3.5 lg:w-4 lg:h-4 shrink-0" strokeWidth={2} />
      <span className="truncate lg:whitespace-normal">{warnings[0]}</span>
    </div>
  );
}

export interface ResultHeroCardProps {
  readonly input: CalculationInput;
  readonly result: CalculationResult;
  readonly thresholds: CategoryThresholds;
  readonly evaluation: BenchmarkEvaluation | null;
  readonly isKeyboardOpen: boolean;
  readonly enableKeyboardMiniBar?: boolean;
  readonly showWarningBanner?: boolean;
  readonly isCompareFull: boolean;
  readonly onAddCompare: () => boolean;
}

function formatDiffShort(diffPercent: number): string {
  const abs = Math.round(Math.abs(diffPercent));
  if (abs < 2) return '貼近中位數';
  return diffPercent < 0 ? `比平均平 ${abs}%` : `比平均貴 ${abs}%`;
}

export function ResultHeroCard({
  input,
  result,
  thresholds,
  evaluation,
  isKeyboardOpen,
  enableKeyboardMiniBar = true,
  showWarningBanner = true,
  isCompareFull,
  onAddCompare,
}: ResultHeroCardProps) {
  const [justAdded, setJustAdded] = useState(false);

  const meta = CATEGORY_META[input.category];
  const isReady =
    result.status === 'ready' && result.hkdPerGramProtein !== null && evaluation !== null;
  const calorieMeta =
    isReady && result.calorieVerdict ? CALORIE_VERDICT_META[result.calorieVerdict] : null;

  const hasWarning = result.warnings.length > 0;
  const isInvalidPurity = result.status === 'invalid' && hasWarning;
  const isLowPurity = result.status === 'ready' && hasWarning && !result.isLiquid;

  const dismissKeyboard = () => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  const handleAddCompareClick = () => {
    const added = onAddCompare();
    if (added) {
      setJustAdded(true);
      window.setTimeout(() => setJustAdded(false), 1600);
    }
  };

  const miniBar = (
    <div
      data-testid="keyboard-mini-bar"
      className={`lg:hidden fixed top-0 inset-x-0 z-40 pt-[env(safe-area-inset-top)] bg-surface/95 backdrop-blur-md border-b border-border-subtle shadow-xs transition-all duration-200 ease-out ${
        isKeyboardOpen
          ? 'translate-y-0 opacity-100 pointer-events-auto'
          : '-translate-y-full opacity-0 pointer-events-none'
      }`}
    >
      <div className="max-w-[520px] mx-auto px-4 h-[52px] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {isReady && result.hkdPerGramProtein !== null ? (
            <>
              <span className="text-[21px] font-mono font-bold tracking-tight tabular-nums text-ink leading-none">
                HK${result.hkdPerGramProtein.toFixed(2)}
              </span>
              <span className="text-xs text-ink-secondary shrink-0">/g</span>
              <span
                className="text-xs font-semibold px-2 py-0.5 rounded-full shrink-0"
                style={{ backgroundColor: evaluation.bgColor, color: evaluation.color }}
              >
                {evaluation.label}
              </span>
              {hasWarning && (
                <AlertTriangle
                  aria-label="純度警告"
                  className="w-3.5 h-3.5 text-tier-expensive shrink-0"
                  strokeWidth={2.2}
                />
              )}
            </>
          ) : (
            <span className="flex items-center gap-1.5 text-sm text-ink-secondary truncate">
              {isInvalidPurity && (
                <AlertTriangle
                  aria-label="數值異常"
                  className="w-4 h-4 text-tier-overpriced shrink-0"
                  strokeWidth={2.2}
                />
              )}
              <span className="truncate">
                {result.status === 'invalid'
                  ? '數值異常，請核對輸入'
                  : result.missingHint ?? '輸入包裝資料即時計算'}
              </span>
            </span>
          )}
        </div>

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={dismissKeyboard}
          className="shrink-0 h-8 px-3 rounded-full bg-brand text-white text-xs font-semibold flex items-center gap-1 active:scale-95 transition-transform"
        >
          <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
          完成
        </button>
      </div>
    </div>
  );

  const purityTileClass = isInvalidPurity
    ? 'bg-tier-overpriced-bg border-tier-overpriced/35'
    : isLowPurity
      ? 'bg-tier-expensive-bg border-tier-expensive/35'
      : 'bg-surface-subtle/75 border-transparent';

  const purityLabelClass = isInvalidPurity
    ? 'text-tier-overpriced'
    : isLowPurity
      ? 'text-tier-expensive'
      : 'text-ink-secondary';

  const purityValueClass = isInvalidPurity
    ? 'text-tier-overpriced'
    : isLowPurity
      ? 'text-tier-expensive'
      : 'text-ink';

  return (
    <>
      {/* 52px Keyboard-Aware Sticky Mini Bar portaled to body to prevent ancestor transform traps */}
      {enableKeyboardMiniBar && typeof document !== 'undefined'
        ? createPortal(miniBar, document.body)
        : null}

      {/* Athletic Precision Result Hero Card (strict fixed height on mobile to prevent form jump) */}
      <section
        aria-label="即時計算結果"
        className="bg-surface border border-border-subtle rounded-2xl px-3.5 mob-card-pad lg:p-4 shadow-card"
      >
        {/* Fixed Single-Row Top Metadata on Mobile (h-5, 0px CLS) & Rich 2-Row on Desktop */}
        <div className="h-5 flex items-center justify-between gap-1.5 overflow-hidden tabular-nums">
          <span className="text-xs font-semibold text-ink-secondary truncate">
            <span className="sm:hidden">{meta.shortLabel}</span>
            <span className="hidden sm:inline">{meta.label}</span>
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            {isReady && evaluation ? (
              <>
                <span
                  className="text-[11px] font-semibold whitespace-nowrap"
                  style={{ color: evaluation.color }}
                >
                  {formatDiffShort(evaluation.diffPercentFromMedian)}
                </span>
                <span
                  className="text-[10px] lg:text-[11px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap"
                  style={{ backgroundColor: evaluation.bgColor, color: evaluation.color }}
                >
                  {evaluation.label}
                </span>
                {calorieMeta && (
                  <span
                    className={`text-[10px] lg:text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${calorieMeta.badgeClass}`}
                  >
                    {calorieMeta.label}
                  </span>
                )}
              </>
            ) : (
              <span
                className={`text-[11px] font-mono whitespace-nowrap ${
                  isInvalidPurity ? 'text-tier-overpriced font-semibold' : 'text-ink-muted'
                }`}
              >
                {isInvalidPurity ? '數值異常，請核對' : `中位數 $${thresholds.median.toFixed(2)}/g`}
              </span>
            )}
          </div>
        </div>

        {/* Fixed-Height Focal Number + Compare CTA */}
        <div className="mt-1.5 lg:mt-2.5 flex items-center justify-between gap-2.5">
          <div className="min-w-0 mob-hero-focal lg:h-[58px] flex flex-col justify-center">
            {isReady && result.hkdPerGramProtein !== null ? (
              <>
                <div className="flex items-baseline gap-1 whitespace-nowrap">
                  <span className="text-[28px] sm:text-[32px] lg:text-[38px] leading-none font-mono font-bold tracking-[-0.03em] tabular-nums text-ink">
                    HK${result.hkdPerGramProtein.toFixed(2)}
                  </span>
                  <span className="text-[11px] lg:text-xs text-ink-secondary font-medium">
                    / g 蛋白質
                  </span>
                </div>
                {input.currency !== 'HKD' && (
                  <p className="text-[10px] lg:text-[11px] leading-tight font-mono text-ink-secondary tabular-nums mt-0.5 truncate">
                    折合總價約 {formatHKD(result.effectiveTotalHKD, 0)}
                  </p>
                )}
              </>
            ) : (
              <>
                <div className="text-[24px] lg:text-[30px] leading-none font-mono font-bold tracking-[-0.02em] tabular-nums text-border-strong">
                  HK$ —.—
                </div>
                <p className="text-[11px] lg:text-xs leading-tight text-ink-secondary mt-0.5 truncate">
                  {result.status === 'invalid'
                    ? '數值異常，請核對輸入欄位'
                    : result.missingHint ?? '輸入包裝資料即時計算'}
                </p>
              </>
            )}
          </div>

          <button
            type="button"
            disabled={!isReady}
            onClick={handleAddCompareClick}
            className={`shrink-0 h-9 lg:h-10 px-3 lg:px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-[0.97] ${
              !isReady
                ? 'bg-surface-subtle text-ink-muted cursor-not-allowed'
                : justAdded
                  ? 'bg-brand-soft text-brand border border-brand/30'
                  : isCompareFull
                    ? 'bg-surface-subtle text-ink-secondary border border-border-subtle hover:bg-surface-hover'
                    : 'bg-brand text-white hover:bg-brand-hover shadow-xs'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5" strokeWidth={2.4} />
                已加入
              </>
            ) : (
              <>
                {isCompareFull ? (
                  <Scale className="w-3.5 h-3.5" strokeWidth={2} />
                ) : (
                  <Plus className="w-3.5 h-3.5" strokeWidth={2.4} />
                )}
                {isCompareFull ? '已滿 6 項' : '加入比較'}
              </>
            )}
          </button>
        </div>

        {/* 5-Tier Benchmark Scale Bar */}
        <div className="mt-1.5 lg:mt-2.5">
          <RatingScaleBar thresholds={thresholds} evaluation={isReady ? evaluation : null} />
        </div>

        {/* Fixed-Height 6-Cell Precision Metric Grid (3 cols x 2 rows) */}
        <div className="mt-2 pt-2 lg:mt-3 lg:pt-3 border-t border-border-subtle/80 grid grid-cols-3 gap-1.5 lg:gap-2 tabular-nums">
          <div className="rounded-xl bg-surface-subtle/75 border border-transparent px-2 mob-metric-pad lg:px-2.5 lg:py-2">
            <div className="text-[10px] leading-tight font-medium text-ink-secondary truncate">
              每 25g 蛋白
            </div>
            <div className="text-[13px] lg:text-sm leading-tight font-mono font-bold text-ink mt-0.5 truncate">
              {isReady && result.hkdPer25gProtein !== null
                ? `$${result.hkdPer25gProtein.toFixed(1)}`
                : '—'}
            </div>
          </div>

          <div className="rounded-xl bg-surface-subtle/75 border border-transparent px-2 mob-metric-pad lg:px-2.5 lg:py-2">
            <div className="text-[10px] leading-tight font-medium text-ink-secondary truncate">
              每份成本
            </div>
            <div className="text-[13px] lg:text-sm leading-tight font-mono font-bold text-ink mt-0.5 truncate">
              {isReady && result.hkdPerServing !== null
                ? `$${result.hkdPerServing.toFixed(1)}`
                : '—'}
            </div>
          </div>

          <div className="rounded-xl bg-surface-subtle/75 border border-transparent px-2 mob-metric-pad lg:px-2.5 lg:py-2">
            <div className="text-[10px] leading-tight font-medium text-ink-secondary truncate">
              總蛋白質
            </div>
            <div className="text-[13px] lg:text-sm leading-tight font-mono font-bold text-ink mt-0.5 truncate">
              {isReady && result.totalProteinG !== null ? formatGrams(result.totalProteinG) : '—'}
            </div>
          </div>

          <div
            data-testid="purity-metric-tile"
            className={`rounded-xl border px-2 mob-metric-pad lg:px-2.5 lg:py-2 transition-colors ${purityTileClass}`}
          >
            <div
              className={`text-[10px] leading-tight font-medium flex items-center justify-between gap-1 ${purityLabelClass}`}
            >
              <span className="truncate">{result.isLiquid ? '蛋白濃度' : '蛋白純度'}</span>
              {(isInvalidPurity || isLowPurity) && (
                <AlertTriangle className="w-3 h-3 shrink-0" strokeWidth={2.2} />
              )}
            </div>
            <div
              className={`text-[13px] lg:text-sm leading-tight font-mono font-bold mt-0.5 truncate ${purityValueClass}`}
            >
              {isInvalidPurity
                ? result.purityPercent !== null
                  ? `${result.purityPercent.toFixed(1)}%`
                  : '異常'
                : isReady
                  ? result.isLiquid
                    ? result.proteinPer100ml !== null
                      ? `${result.proteinPer100ml.toFixed(1)}g`
                      : '—'
                    : result.purityPercent !== null
                      ? `${result.purityPercent.toFixed(1)}%`
                      : '—'
                  : '—'}
            </div>
          </div>

          <div className="rounded-xl bg-surface-subtle/75 border border-transparent px-2 mob-metric-pad lg:px-2.5 lg:py-2">
            <div className="text-[10px] leading-tight font-medium text-ink-secondary truncate">
              熱量比
            </div>
            <div className="text-[13px] lg:text-sm leading-tight font-mono font-bold text-ink mt-0.5 truncate">
              {isReady && result.proteinCalorieRatioPercent !== null
                ? `${Math.round(result.proteinCalorieRatioPercent)}%`
                : '—'}
            </div>
          </div>

          <div className="rounded-xl bg-surface-subtle/75 border border-transparent px-2 mob-metric-pad lg:px-2.5 lg:py-2">
            <div className="text-[10px] leading-tight font-medium text-ink-secondary truncate">
              每 100 kcal
            </div>
            <div className="text-[13px] lg:text-sm leading-tight font-mono font-bold text-ink mt-0.5 truncate">
              {isReady && result.proteinPer100Kcal !== null
                ? `${result.proteinPer100Kcal.toFixed(1)}g`
                : '—'}
            </div>
          </div>
        </div>

        {/* Desktop-only Inline Warning Banner (mobile renders below CalculatorForm for 0px shift) */}
        {showWarningBanner && (
          <ResultWarningBanner
            status={result.status}
            warnings={result.warnings}
            className="mt-2.5"
          />
        )}
      </section>
    </>
  );
}
