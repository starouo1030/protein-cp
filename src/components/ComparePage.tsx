import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Calculator,
  Check,
  Pencil,
  PiggyBank,
  Scale,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import type {
  CalculationInput,
  CategoryThresholds,
  CompareItem,
  CompareSortMode,
  FxRates,
  ProductCategory,
} from '../types/protein';
import { CATEGORY_META } from '../data/hkBenchmarks';
import { evaluateCompareItems, MAX_COMPARE_ITEMS } from '../lib/compare';
import { formatHKD } from '../lib/units';

export interface ComparePageProps {
  readonly items: CompareItem[];
  readonly fxRates: FxRates;
  readonly getThresholds: (category: ProductCategory) => CategoryThresholds;
  readonly onRename: (id: string, name: string) => void;
  readonly onRemove: (id: string) => void;
  readonly onClearAll: () => void;
  readonly onLoadToCalculator: (input: CalculationInput, name: string) => void;
  readonly onGoToCalculator: () => void;
  readonly onLoadSamplePair: () => void;
}

export function ComparePage({
  items,
  fxRates,
  getThresholds,
  onRename,
  onRemove,
  onClearAll,
  onLoadToCalculator,
  onGoToCalculator,
  onLoadSamplePair,
}: ComparePageProps) {
  const [sortBy, setSortBy] = useState<CompareSortMode>('cheapest');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');

  const summary = useMemo(
    () => evaluateCompareItems(items, fxRates, getThresholds, sortBy),
    [items, fxRates, getThresholds, sortBy]
  );

  const startEditing = (item: CompareItem) => {
    setEditingId(item.id);
    setDraftName(item.name);
  };

  const commitEdit = (id: string) => {
    const trimmed = draftName.trim();
    if (trimmed) {
      onRename(id, trimmed);
    }
    setEditingId(null);
  };

  if (items.length === 0) {
    return (
      <section
        aria-label="商品比較空狀態"
        className="animate-fade-up bg-surface border border-border-subtle rounded-2xl p-6 sm:p-10 shadow-card text-center max-w-xl mx-auto mt-2 lg:mt-8"
      >
        <div className="w-14 h-14 rounded-2xl bg-brand-soft text-brand mx-auto flex items-center justify-center">
          <Scale className="w-7 h-7" strokeWidth={1.9} />
        </div>
        <h2 className="text-lg font-bold text-ink mt-4 tracking-[-0.02em]">
          尚未加入任何比較商品
        </h2>
        <p className="text-sm text-ink-secondary mt-2 leading-relaxed max-w-md mx-auto">
          在「計算」頁或「香港基準」頁點擊「加入比較」，即可並排比對每克蛋白質單價、純度與熱量比，一眼找出最抵選擇（最多可釘選 {MAX_COMPARE_ITEMS} 項）。
        </p>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onGoToCalculator}
            className="w-full sm:w-auto h-11 px-5 rounded-xl bg-brand text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-brand-hover transition-colors active:scale-[0.98]"
          >
            <Calculator className="w-4 h-4" strokeWidth={2} />
            前往計算機輸入
          </button>
          <button
            type="button"
            onClick={onLoadSamplePair}
            className="w-full sm:w-auto h-11 px-5 rounded-xl bg-surface-subtle text-ink text-sm font-semibold border border-border-subtle flex items-center justify-center gap-2 hover:bg-surface-hover transition-colors active:scale-[0.98]"
          >
            <Sparkles className="w-4 h-4 text-brand" strokeWidth={2} />
            載入熱門對比（Myprotein vs ON）
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Winner Summary Banner (when >= 2 ready items) */}
      {summary.bestItem && summary.worstItem && summary.bestItem.result.hkdPerGramProtein !== null && (
        <section
          aria-label="最抵勝出摘要"
          className="rounded-2xl bg-brand text-white p-4 sm:p-5 shadow-elevated"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-mint text-ink text-[11px] font-bold">
                <Trophy className="w-3.5 h-3.5" strokeWidth={2.2} />
                #1 最抵勝出
              </span>
              <h2 className="text-base sm:text-lg font-bold mt-2 truncate">
                {summary.bestItem.item.name}
              </h2>
            </div>

            <div className="text-right shrink-0">
              <div className="text-2xl sm:text-3xl font-mono font-bold tabular-nums leading-none">
                HK${summary.bestItem.result.hkdPerGramProtein.toFixed(2)}
              </div>
              <div className="text-[11px] text-white/80 font-mono mt-1">/ g 蛋白質</div>
            </div>
          </div>

          {summary.savingsPerKgProteinHKD !== null && summary.savingsPerKgProteinHKD >= 1 && (
            <div className="mt-3 pt-3 border-t border-white/15 flex items-center gap-2 text-xs text-white/95 font-medium">
              <PiggyBank className="w-4 h-4 shrink-0 text-brand-mint" strokeWidth={2} />
              <span>
                每買 1kg 蛋白質較最貴選項可慳{' '}
                <strong className="font-mono font-bold tabular-nums text-brand-mint">
                  {formatHKD(summary.savingsPerKgProteinHKD, 0)}
                </strong>
              </span>
            </div>
          )}
        </section>
      )}

      {/* Sort & Bulk Controls Toolbar */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div
          role="group"
          aria-label="比較排序方式"
          className="inline-flex items-center p-1 rounded-xl bg-surface-subtle border border-border-subtle"
        >
          <button
            type="button"
            onClick={() => setSortBy('cheapest')}
            className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors ${
              sortBy === 'cheapest'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            由平至貴
          </button>
          <button
            type="button"
            onClick={() => setSortBy('recent')}
            className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors ${
              sortBy === 'recent'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            加入順序
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden sm:inline text-xs font-mono text-ink-secondary tabular-nums">
            已釘選 {items.length} / {MAX_COMPARE_ITEMS} 項
          </span>
          <button
            type="button"
            onClick={onClearAll}
            className="h-8 px-2.5 rounded-lg text-xs font-semibold text-ink-secondary hover:text-tier-overpriced hover:bg-tier-overpriced-bg/60 flex items-center gap-1 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" strokeWidth={2} />
            清空全部
          </button>
        </div>
      </div>

      {/* Responsive Comparison Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {summary.evaluated.map((entry) => {
          const { item, result, evaluation, rank, diffPercentFromBest } = entry;
          const isEditing = editingId === item.id;
          const catMeta = CATEGORY_META[item.input.category];

          return (
            <article
              key={item.id}
              className={`bg-surface rounded-2xl p-4 shadow-card flex flex-col justify-between gap-3.5 border transition-colors ${
                entry.isCheapest ? 'border-2 border-brand' : 'border-border-subtle'
              }`}
            >
              <div className="space-y-3">
                {/* Top Badges Row */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {rank !== null && (
                      <span
                        className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full ${
                          entry.isCheapest
                            ? 'bg-brand text-white'
                            : 'bg-surface-subtle text-ink-secondary'
                        }`}
                      >
                        #{rank}
                        {entry.isCheapest ? ' 最抵' : ''}
                      </span>
                    )}
                    {entry.isHighestPurity && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-brand-soft text-brand">
                        最高純度
                      </span>
                    )}
                    {entry.isLeanest && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-lean-bg text-lean">
                        最減脂
                      </span>
                    )}
                  </div>

                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-surface-subtle text-ink-secondary">
                    {catMeta.shortLabel}
                  </span>
                </div>

                {/* Product Name with Inline Edit */}
                {isEditing ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={draftName}
                      autoFocus
                      maxLength={60}
                      onChange={(e) => setDraftName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitEdit(item.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      onBlur={() => commitEdit(item.id)}
                      aria-label="編輯商品名稱"
                      className="flex-1 min-w-0 h-9 px-2.5 rounded-lg bg-surface-subtle border border-brand text-sm font-semibold text-ink focus:bg-surface focus:outline-none"
                    />
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => commitEdit(item.id)}
                      aria-label="儲存名稱"
                      className="w-8 h-8 rounded-lg bg-brand text-white flex items-center justify-center shrink-0"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setEditingId(null)}
                      aria-label="取消編輯"
                      className="w-8 h-8 rounded-lg bg-surface-subtle text-ink-secondary flex items-center justify-center shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-[15px] font-bold text-ink leading-snug break-words">
                      {item.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() => startEditing(item)}
                      aria-label={`重新命名 ${item.name}`}
                      className="w-7 h-7 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-subtle flex items-center justify-center shrink-0 transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" strokeWidth={2} />
                    </button>
                  </div>
                )}

                {/* Focal Price + Tier + Diff From Best */}
                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span className="text-[26px] leading-none font-mono font-bold tabular-nums text-ink">
                      {result.hkdPerGramProtein !== null
                        ? `HK$${result.hkdPerGramProtein.toFixed(2)}`
                        : '—'}
                    </span>
                    <span className="text-xs font-mono text-ink-secondary">/ g</span>
                    {evaluation && (
                      <span
                        className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                        style={{ backgroundColor: evaluation.bgColor, color: evaluation.color }}
                      >
                        {evaluation.label}
                      </span>
                    )}
                  </div>

                  {diffPercentFromBest !== null && items.length >= 2 && (
                    <span
                      className={`text-xs font-mono font-bold tabular-nums shrink-0 ${
                        diffPercentFromBest < 0.5 ? 'text-brand' : 'text-tier-overpriced'
                      }`}
                    >
                      {diffPercentFromBest < 0.5
                        ? '最抵基準'
                        : `+${Math.round(diffPercentFromBest)}%`}
                    </span>
                  )}
                </div>

                {/* Compact 5-Metric Strip */}
                <div className="rounded-xl bg-surface-subtle/75 border border-border-subtle/60 px-2 py-2.5 grid grid-cols-5 gap-1 text-center tabular-nums">
                  <div>
                    <div className="text-[10px] text-ink-secondary">售價</div>
                    <div className="text-xs font-mono font-bold text-ink mt-0.5">
                      ${Math.round(result.effectiveTotalHKD)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-ink-secondary">每 25g</div>
                    <div className="text-xs font-mono font-bold text-ink mt-0.5">
                      {result.hkdPer25gProtein !== null
                        ? `$${result.hkdPer25gProtein.toFixed(1)}`
                        : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-ink-secondary">每份</div>
                    <div className="text-xs font-mono font-bold text-ink mt-0.5">
                      {result.hkdPerServing !== null ? `$${result.hkdPerServing.toFixed(1)}` : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-ink-secondary">
                      {result.isLiquid ? '濃度' : '純度'}
                    </div>
                    <div
                      className={`text-xs font-mono font-bold mt-0.5 ${
                        entry.isHighestPurity ? 'text-brand' : 'text-ink'
                      }`}
                    >
                      {result.isLiquid
                        ? result.proteinPer100ml !== null
                          ? `${result.proteinPer100ml.toFixed(1)}g`
                          : '—'
                        : result.purityPercent !== null
                          ? `${result.purityPercent.toFixed(1)}%`
                          : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-ink-secondary">熱量比</div>
                    <div
                      className={`text-xs font-mono font-bold mt-0.5 ${
                        entry.isLeanest ? 'text-brand' : 'text-ink'
                      }`}
                    >
                      {result.proteinCalorieRatioPercent !== null
                        ? `${Math.round(result.proteinCalorieRatioPercent)}%`
                        : '—'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Card Bottom Actions */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onLoadToCalculator(item.input, item.name)}
                  className={`flex-1 h-10 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] ${
                    entry.isCheapest
                      ? 'bg-brand text-white hover:bg-brand-hover'
                      : 'bg-surface-subtle text-ink hover:bg-surface-hover'
                  }`}
                >
                  載入試算
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2.2} />
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  aria-label={`移除 ${item.name}`}
                  className="w-10 h-10 rounded-xl bg-surface-subtle text-ink-secondary hover:text-tier-overpriced hover:bg-tier-overpriced-bg/70 flex items-center justify-center transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.9} />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
