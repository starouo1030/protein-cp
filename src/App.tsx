import { useCallback, useMemo, useRef, useState } from 'react';
import { ArrowRight, Info } from 'lucide-react';
import type {
  AppTab,
  BenchmarkProduct,
  CalculationInput,
  ProductCategory,
} from './types/protein';
import { DEFAULT_COMPARE_SAMPLE_IDS, HK_BENCHMARK_PRODUCTS } from './data/hkBenchmarks';
import { evaluateCompareItems, MAX_COMPARE_ITEMS } from './lib/compare';
import { isLiquidUnit } from './lib/units';
import { useAppStorage } from './hooks/useAppStorage';
import { useCalculatorState } from './hooks/useCalculatorState';
import { useKeyboardState } from './hooks/useKeyboardState';
import { AppShell } from './components/AppShell';
import { CategoryPills } from './components/CategoryPills';
import { ResultHeroCard, ResultWarningBanner } from './components/ResultHeroCard';
import { CalculatorForm } from './components/CalculatorForm';
import { ComparePage } from './components/ComparePage';
import { BenchmarkView } from './components/BenchmarkView';
import { SettingsSheet } from './components/SettingsSheet';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('calculator');
  const [settingsCategory, setSettingsCategory] = useState<ProductCategory>('wpc');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const storage = useAppStorage();
  const calc = useCalculatorState(storage.fxRates, storage.getThresholds);
  const { isKeyboardOpen } = useKeyboardState();

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2000);
  }, []);

  const comparePreview = useMemo(
    () => evaluateCompareItems(storage.compareItems, storage.fxRates, storage.getThresholds, 'cheapest'),
    [storage.compareItems, storage.fxRates, storage.getThresholds]
  );

  const handleAddCurrentToCompare = useCallback((): boolean => {
    if (calc.result.status !== 'ready') return false;
    const outcome = storage.addCompareItem(calc.calculationInput);
    if (!outcome.added) {
      showToast(`比較清單已滿 ${MAX_COMPARE_ITEMS} 項，請先移除舊商品`);
      return false;
    }
    showToast(`已加入比較（${outcome.item?.name}）`);
    return true;
  }, [calc.result.status, calc.calculationInput, storage, showToast]);

  const handleApplyBenchmarkPreset = useCallback(
    (preset: BenchmarkProduct) => {
      calc.loadInput(preset.presetInput);
      setActiveTab('calculator');
      showToast(`已載入試算：${preset.name}`);
    },
    [calc, showToast]
  );

  const handleAddBenchmarkToCompare = useCallback(
    (preset: BenchmarkProduct): boolean => {
      const outcome = storage.addCompareItem(preset.presetInput, preset.name);
      if (!outcome.added) {
        showToast(`比較清單已滿 ${MAX_COMPARE_ITEMS} 項，請先移除舊商品`);
        return false;
      }
      showToast(`已加入比較：${preset.name}`);
      return true;
    },
    [storage, showToast]
  );

  const handleLoadCompareToCalculator = useCallback(
    (input: CalculationInput, name: string) => {
      calc.loadInput(input);
      setActiveTab('calculator');
      showToast(`已載入試算：${name}`);
    },
    [calc, showToast]
  );

  const handleLoadSampleComparePair = useCallback(() => {
    const samples = DEFAULT_COMPARE_SAMPLE_IDS.map((id) =>
      HK_BENCHMARK_PRODUCTS.find((p) => p.id === id)
    ).filter((p): p is BenchmarkProduct => Boolean(p));

    for (const sample of samples) {
      storage.addCompareItem(sample.presetInput, sample.name);
    }
    showToast('已載入熱門對比範例');
  }, [storage, showToast]);

  const handleOpenThresholdSettings = useCallback((cat: ProductCategory) => {
    setSettingsCategory(cat);
    setActiveTab('settings');
  }, []);

  const showCannedFoodTip =
    calc.category === 'food' && !isLiquidUnit(calc.netWeightUnit);

  return (
    <AppShell
      activeTab={activeTab}
      compareCount={storage.compareItems.length}
      isKeyboardOpen={isKeyboardOpen}
      lockMobileScroll={activeTab === 'calculator' && !isKeyboardOpen}
      toastMessage={toastMessage}
      onTabChange={setActiveTab}
    >
      {activeTab === 'calculator' && (
        <div className="mob-calc-stack lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start animate-fade-up">
          {/* Mobile Category Pills (top of stack) */}
          <div className="lg:hidden">
            <CategoryPills activeCategory={calc.category} onChange={calc.handleCategoryChange} />
          </div>

          {/* Mobile Result Hero Card (above form for instant glance; warning moved below form for 0px shift) */}
          <div className="lg:hidden">
            <ResultHeroCard
              input={calc.calculationInput}
              result={calc.result}
              thresholds={calc.thresholds}
              evaluation={calc.evaluation}
              isKeyboardOpen={isKeyboardOpen}
              enableKeyboardMiniBar={true}
              showWarningBanner={false}
              isCompareFull={storage.compareItems.length >= MAX_COMPARE_ITEMS}
              onAddCompare={handleAddCurrentToCompare}
            />
          </div>

          {/* Left Column on Desktop (7 cols): Category Pills + Calculator Form */}
          <div className="lg:col-span-7 space-y-3 lg:space-y-4">
            <div className="hidden lg:block">
              <CategoryPills activeCategory={calc.category} onChange={calc.handleCategoryChange} />
            </div>

            <CalculatorForm
              input={calc.calculationInput}
              raw={calc.raw}
              result={calc.result}
              hasAnyInput={calc.hasAnyInput}
              onCurrencyChange={calc.setCurrency}
              onWeightUnitChange={calc.setNetWeightUnit}
              onRawChange={calc.handleRawChange}
              onProteinPerServingChange={calc.handleProteinPerServingChange}
              onProteinPer100Change={calc.handleProteinPer100Change}
              onClear={calc.clearForm}
              onResetDefault={calc.resetToDefault}
            />

            {/* Mobile unified single-line status slot below form (0px shift, fits in 1 locked screen) */}
            {calc.result.warnings.length > 0 ? (
              <div className="lg:hidden">
                <ResultWarningBanner
                  status={calc.result.status}
                  warnings={calc.result.warnings}
                />
              </div>
            ) : showCannedFoodTip ? (
              <p className="lg:hidden flex items-center gap-1.5 rounded-xl bg-surface-subtle/80 px-2.5 py-1.5 text-[11px] leading-tight font-medium text-ink-secondary">
                <Info className="w-3.5 h-3.5 shrink-0 text-brand" strokeWidth={2} />
                <span className="truncate">
                  罐頭（如水浸吞拿魚）請按標籤填「瀝乾後固體重」
                </span>
              </p>
            ) : null}

            {/* Desktop food canned tip below form */}
            {showCannedFoodTip && (
              <p className="hidden lg:flex items-center gap-1.5 rounded-xl bg-surface-subtle/80 px-3 py-2 text-xs font-medium text-ink-secondary">
                <Info className="w-4 h-4 shrink-0 text-brand" strokeWidth={2} />
                罐頭（如水浸吞拿魚）請按營養標籤填寫「瀝乾後固體重」
              </p>
            )}
          </div>

          {/* Right Sticky Column on Desktop (5 cols): Result Hero Card + Pinned Compare Preview */}
          <aside className="hidden lg:block lg:col-span-5 lg:sticky lg:top-20 space-y-4">
            <ResultHeroCard
              input={calc.calculationInput}
              result={calc.result}
              thresholds={calc.thresholds}
              evaluation={calc.evaluation}
              isKeyboardOpen={false}
              enableKeyboardMiniBar={false}
              showWarningBanner={true}
              isCompareFull={storage.compareItems.length >= MAX_COMPARE_ITEMS}
              onAddCompare={handleAddCurrentToCompare}
            />

            {comparePreview.evaluated.length > 0 && (
              <section
                aria-label="已釘選比較預覽"
                className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-card space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-ink">
                    已釘選比較 ({comparePreview.evaluated.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('compare')}
                    className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1"
                  >
                    查看全部
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  {comparePreview.evaluated.slice(0, 3).map((entry) => (
                    <button
                      key={entry.item.id}
                      type="button"
                      onClick={() => setActiveTab('compare')}
                      className="w-full rounded-xl bg-surface-subtle/75 hover:bg-surface-hover/80 px-3 py-2 flex items-center justify-between gap-2 text-left transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[11px] font-mono font-bold text-ink-secondary shrink-0">
                          #{entry.rank ?? '—'}
                        </span>
                        <span className="text-xs font-semibold text-ink truncate">
                          {entry.item.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                        <span className="text-xs font-mono font-bold text-ink">
                          {entry.result.hkdPerGramProtein !== null
                            ? `$${entry.result.hkdPerGramProtein.toFixed(2)}/g`
                            : '—'}
                        </span>
                        {entry.isCheapest ? (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-brand-soft text-brand">
                            最抵
                          </span>
                        ) : entry.diffPercentFromBest !== null &&
                          entry.diffPercentFromBest >= 1 ? (
                          <span className="text-[10px] font-mono text-ink-secondary">
                            +{Math.round(entry.diffPercentFromBest)}%
                          </span>
                        ) : null}
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </aside>
        </div>
      )}

      {activeTab === 'compare' && (
        <ComparePage
          items={storage.compareItems}
          fxRates={storage.fxRates}
          getThresholds={storage.getThresholds}
          onRename={storage.renameCompareItem}
          onRemove={storage.removeCompareItem}
          onClearAll={() => {
            storage.clearCompareItems();
            showToast('已清空比較清單');
          }}
          onLoadToCalculator={handleLoadCompareToCalculator}
          onGoToCalculator={() => setActiveTab('calculator')}
          onLoadSamplePair={handleLoadSampleComparePair}
        />
      )}

      {activeTab === 'benchmarks' && (
        <BenchmarkView
          initialCategory={calc.category}
          fxRates={storage.fxRates}
          customThresholds={storage.customThresholds}
          getThresholds={storage.getThresholds}
          onApplyPreset={handleApplyBenchmarkPreset}
          onAddComparePreset={handleAddBenchmarkToCompare}
          onOpenThresholdSettings={handleOpenThresholdSettings}
        />
      )}

      {activeTab === 'settings' && (
        <SettingsSheet
          initialCategory={settingsCategory}
          fxRates={storage.fxRates}
          customThresholds={storage.customThresholds}
          getThresholds={storage.getThresholds}
          onSaveThresholds={storage.setCategoryThresholds}
          onResetThresholds={storage.resetCategoryThresholds}
          onSaveFxRates={storage.setFxRates}
          onResetFxRates={storage.resetFxRates}
          onImportBackup={storage.importBackup}
        />
      )}
    </AppShell>
  );
}
