import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Check, Plus, Search, SlidersHorizontal } from 'lucide-react';
import type {
  BenchmarkProduct,
  CategoryThresholds,
  FxRates,
  ProductCategory,
} from '../types/protein';
import {
  BENCHMARK_SURVEY_DATE,
  CATEGORY_META,
  HK_BENCHMARK_PRODUCTS,
  evaluateBenchmark,
} from '../data/hkBenchmarks';
import { calculateProteinMetrics } from '../lib/calculator';
import { formatHKD } from '../lib/units';
import { CategoryPills } from './CategoryPills';

export interface BenchmarkViewProps {
  readonly initialCategory: ProductCategory;
  readonly fxRates: FxRates;
  readonly customThresholds: Partial<Record<ProductCategory, CategoryThresholds>>;
  readonly getThresholds: (category: ProductCategory) => CategoryThresholds;
  readonly onApplyPreset: (product: BenchmarkProduct) => void;
  readonly onAddComparePreset: (product: BenchmarkProduct) => boolean;
  readonly onOpenThresholdSettings: (category: ProductCategory) => void;
}

export function BenchmarkView({
  initialCategory,
  fxRates,
  customThresholds,
  getThresholds,
  onApplyPreset,
  onAddComparePreset,
  onOpenThresholdSettings,
}: BenchmarkViewProps) {
  const [activeCategory, setActiveCategory] = useState<ProductCategory>(initialCategory);
  const [query, setQuery] = useState('');
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  useEffect(() => {
    setActiveCategory(initialCategory);
  }, [initialCategory]);

  const meta = CATEGORY_META[activeCategory];
  const thresholds = getThresholds(activeCategory);
  const isCustomized = Boolean(customThresholds[activeCategory]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HK_BENCHMARK_PRODUCTS.filter((p) => {
      if (p.category !== activeCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.channel.toLowerCase().includes(q) ||
        p.specLabel.toLowerCase().includes(q)
      );
    }).map((product) => {
      const calc = calculateProteinMetrics(product.presetInput, fxRates);
      const hkdPerG = calc.hkdPerGramProtein ?? 0;
      const evalResult = evaluateBenchmark(hkdPerG, thresholds);
      return { product, hkdPerG, evalResult };
    });
  }, [activeCategory, query, fxRates, thresholds]);

  const handleCompareClick = (product: BenchmarkProduct) => {
    const ok = onAddComparePreset(product);
    if (ok) {
      setRecentlyAddedId(product.id);
      window.setTimeout(() => {
        setRecentlyAddedId((curr) => (curr === product.id ? null : curr));
      }, 1500);
    }
  };

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Desktop Heading */}
      <div className="hidden lg:flex items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-[-0.02em] text-ink">香港市場價格基準</h1>
          <p className="text-xs text-ink-secondary mt-1">
            參考調查：{BENCHMARK_SURVEY_DATE}（HKTVmall · iHerb · Myprotein · Decathlon · 超市）
          </p>
        </div>
      </div>

      {/* Category Selector */}
      <CategoryPills
        activeCategory={activeCategory}
        onChange={setActiveCategory}
        ariaLabel="香港基準分類"
      />

      {/* Responsive 12-Col Layout on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
        {/* Left Sticky Column: Threshold Breakdown */}
        <section className="lg:col-span-4 lg:sticky lg:top-20 bg-surface border border-border-subtle rounded-2xl p-4 shadow-card space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-ink">{meta.label}</h2>
                {isCustomized && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-brand-soft text-brand">
                    已自訂
                  </span>
                )}
              </div>
              <p className="text-xs text-ink-secondary leading-relaxed mt-1">{meta.description}</p>
            </div>

            <button
              type="button"
              onClick={() => onOpenThresholdSettings(activeCategory)}
              className="shrink-0 h-8 px-2.5 rounded-lg bg-surface-subtle hover:bg-surface-hover text-xs font-semibold text-ink flex items-center gap-1 transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-brand" strokeWidth={2} />
              自訂門檻
            </button>
          </div>

          <div className="grid grid-cols-5 gap-1.5 text-center tabular-nums">
            <div className="rounded-xl bg-tier-best-bg py-2 px-1">
              <div className="text-[10px] font-bold text-tier-best">極抵</div>
              <div className="text-[10px] font-mono text-tier-best mt-0.5">
                &lt;${thresholds.bestMax.toFixed(2)}
              </div>
            </div>
            <div className="rounded-xl bg-tier-cheap-bg py-2 px-1">
              <div className="text-[10px] font-bold text-tier-cheap">便宜</div>
              <div className="text-[10px] font-mono text-tier-cheap mt-0.5">
                ${thresholds.bestMax.toFixed(2)}–{thresholds.cheapMax.toFixed(2)}
              </div>
            </div>
            <div className="rounded-xl bg-tier-average-bg py-2 px-1">
              <div className="text-[10px] font-bold text-tier-average">平均</div>
              <div className="text-[10px] font-mono text-tier-average mt-0.5">
                ${thresholds.cheapMax.toFixed(2)}–{thresholds.averageMax.toFixed(2)}
              </div>
            </div>
            <div className="rounded-xl bg-tier-expensive-bg py-2 px-1">
              <div className="text-[10px] font-bold text-tier-expensive">偏貴</div>
              <div className="text-[10px] font-mono text-tier-expensive mt-0.5">
                ${thresholds.averageMax.toFixed(2)}–{thresholds.expensiveMax.toFixed(2)}
              </div>
            </div>
            <div className="rounded-xl bg-tier-overpriced-bg py-2 px-1">
              <div className="text-[10px] font-bold text-tier-overpriced">超貴</div>
              <div className="text-[10px] font-mono text-tier-overpriced mt-0.5">
                &gt;${thresholds.expensiveMax.toFixed(2)}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-border-subtle/70 flex items-center justify-between text-[11px] text-ink-secondary">
            <span>香港市場中位數</span>
            <span className="font-mono font-bold text-ink tabular-nums">
              HK${thresholds.median.toFixed(2)} / g
            </span>
          </div>
        </section>

        {/* Right Column: Search + Reference Products */}
        <div className="lg:col-span-8 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜尋品牌或渠道（如 iHerb、Myprotein、雞胸）"
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-surface border border-border-subtle text-sm text-ink shadow-xs focus:border-brand focus:outline-none transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {items.map(({ product, hkdPerG, evalResult }) => {
              const added = recentlyAddedId === product.id;
              return (
                <article
                  key={product.id}
                  className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-card flex flex-col justify-between gap-3 hover:border-border-strong transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-surface-subtle text-ink-secondary">
                          {product.channel}
                        </span>
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                          style={{ backgroundColor: evalResult.bgColor, color: evalResult.color }}
                        >
                          {evalResult.label}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-ink mt-1.5 leading-snug">
                        {product.name}
                      </h3>
                      <p className="text-[11px] text-ink-secondary mt-1 tabular-nums">
                        參考價 {formatHKD(product.presetInput.price ?? 0, 0)} · {product.specLabel}
                      </p>
                      {product.note && (
                        <p className="text-[11px] text-ink-muted mt-1 leading-relaxed">
                          {product.note}
                        </p>
                      )}
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <div className="text-lg font-mono font-bold text-brand leading-tight">
                        ${hkdPerG.toFixed(2)}
                      </div>
                      <div className="text-[10px] font-mono text-ink-secondary">/ g</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-border-subtle/60">
                    <button
                      type="button"
                      onClick={() => handleCompareClick(product)}
                      className={`h-9 px-3 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all active:scale-[0.98] ${
                        added
                          ? 'bg-brand-soft text-brand'
                          : 'bg-surface-subtle text-ink hover:bg-surface-hover'
                      }`}
                    >
                      {added ? (
                        <>
                          <Check className="w-3.5 h-3.5" strokeWidth={2.3} />
                          已加入
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
                          比較
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onApplyPreset(product)}
                      className="h-9 px-3.5 rounded-xl bg-brand text-white text-xs font-semibold flex items-center gap-1 hover:bg-brand-hover active:scale-[0.98] transition-all"
                    >
                      試算
                      <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2.2} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {items.length === 0 && (
            <div className="bg-surface border border-border-subtle rounded-2xl p-8 text-center">
              <p className="text-sm font-medium text-ink-secondary">
                找不到符合「{query}」的參考商品。
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
