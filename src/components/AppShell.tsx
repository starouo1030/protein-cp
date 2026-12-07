import { useEffect, type ReactNode } from 'react';
import { BarChart3, Calculator, Scale, SlidersHorizontal } from 'lucide-react';
import type { AppTab } from '../types/protein';
import { BENCHMARK_SURVEY_DATE } from '../data/hkBenchmarks';
import { MAX_COMPARE_ITEMS } from '../lib/compare';

export interface AppShellProps {
  readonly activeTab: AppTab;
  readonly compareCount: number;
  readonly isKeyboardOpen: boolean;
  readonly lockMobileScroll?: boolean;
  readonly toastMessage: string | null;
  readonly onTabChange: (tab: AppTab) => void;
  readonly children: ReactNode;
}

const NAV_ITEMS: ReadonlyArray<{
  id: AppTab;
  label: string;
  icon: typeof Calculator;
}> = [
  { id: 'calculator', label: '計算', icon: Calculator },
  { id: 'compare', label: '比較', icon: Scale },
  { id: 'benchmarks', label: '香港基準', icon: BarChart3 },
  { id: 'settings', label: '設定', icon: SlidersHorizontal },
];

export function AppShell({
  activeTab,
  compareCount,
  isKeyboardOpen,
  lockMobileScroll = false,
  toastMessage,
  onTabChange,
  children,
}: AppShellProps) {
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    if (lockMobileScroll) {
      html.classList.add('mob-scroll-locked');
      body.classList.add('mob-scroll-locked');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    } else {
      html.classList.remove('mob-scroll-locked');
      body.classList.remove('mob-scroll-locked');
    }
    return () => {
      html.classList.remove('mob-scroll-locked');
      body.classList.remove('mob-scroll-locked');
    };
  }, [lockMobileScroll]);

  return (
    <div
      className={`bg-canvas text-ink flex flex-col ${
        lockMobileScroll
          ? 'h-dvh overflow-hidden overscroll-none lg:h-auto lg:min-h-dvh lg:overflow-visible'
          : 'min-h-dvh'
      }`}
    >
      {/* Desktop Sticky Top Navigation Bar */}
      <header className="hidden lg:block sticky top-0 z-30 bg-surface/95 backdrop-blur-md border-b border-border-subtle">
        <div className="max-w-[1120px] mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => onTabChange('calculator')}
            className="flex items-center gap-2.5 text-left group"
          >
            <span className="w-9 h-9 rounded-xl bg-brand text-white flex items-center justify-center shadow-xs group-hover:bg-brand-hover transition-colors">
              <Calculator className="w-4.5 h-4.5" strokeWidth={2} />
            </span>
            <span className="flex items-center gap-2">
              <span className="text-[17px] font-bold tracking-[-0.025em] text-ink">蛋白 CP</span>
              <span className="px-2 py-0.5 rounded-full bg-brand-soft text-brand text-[11px] font-semibold tracking-wide">
                HK
              </span>
            </span>
          </button>

          <nav aria-label="主導覽" className="flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative h-10 px-4 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors ${
                    active
                      ? 'bg-brand-soft text-brand'
                      : 'text-ink-secondary hover:text-ink hover:bg-surface-subtle/70'
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={active ? 2.2 : 1.8} />
                  <span>{item.label}</span>
                  {item.id === 'compare' && compareCount > 0 && (
                    <span
                      className={`min-w-5 h-5 px-1.5 rounded-full text-[11px] font-mono font-semibold tabular-nums inline-flex items-center justify-center ${
                        active ? 'bg-brand text-white' : 'bg-surface-subtle text-ink'
                      }`}
                    >
                      {compareCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-subtle/90 border border-border-subtle text-xs font-medium text-ink-secondary">
            <span className="w-2 h-2 rounded-full bg-brand" aria-hidden="true" />
            <span>{BENCHMARK_SURVEY_DATE}香港基準</span>
          </div>
        </div>
      </header>

      {/* Mobile Slim Top Header */}
      <header className="lg:hidden sticky top-0 z-20 bg-canvas/92 backdrop-blur-md border-b border-border-subtle/70">
        <div className="max-w-[520px] mx-auto px-3.5 mob-header-h flex items-center justify-between gap-2">
          {activeTab === 'calculator' && (
            <>
              <button
                type="button"
                onClick={() => onTabChange('calculator')}
                className="flex items-center gap-2"
              >
                <span className="w-7 h-7 rounded-lg bg-brand text-white flex items-center justify-center">
                  <Calculator className="w-4 h-4" strokeWidth={2} />
                </span>
                <span className="text-[15px] font-bold tracking-[-0.02em] text-ink">蛋白 CP</span>
                <span className="px-2 py-0.5 rounded-full bg-surface-subtle text-ink-secondary text-[10px] font-semibold">
                  香港基準
                </span>
              </button>
              <span className="px-2.5 py-1 rounded-full bg-surface border border-border-subtle text-[11px] font-medium text-ink-secondary">
                {BENCHMARK_SURVEY_DATE}
              </span>
            </>
          )}

          {activeTab === 'compare' && (
            <>
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-brand" strokeWidth={2.2} />
                <h1 className="text-[15px] font-bold tracking-[-0.02em] text-ink">商品比較</h1>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-surface border border-border-subtle text-[11px] font-mono font-semibold tabular-nums text-ink-secondary">
                {compareCount} / {MAX_COMPARE_ITEMS} 項
              </span>
            </>
          )}

          {activeTab === 'benchmarks' && (
            <>
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-brand" strokeWidth={2.2} />
                <h1 className="text-[15px] font-bold tracking-[-0.02em] text-ink">香港市場基準</h1>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-surface border border-border-subtle text-[11px] font-medium text-ink-secondary">
                {BENCHMARK_SURVEY_DATE}調查
              </span>
            </>
          )}

          {activeTab === 'settings' && (
            <>
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-brand" strokeWidth={2.2} />
                <h1 className="text-[15px] font-bold tracking-[-0.02em] text-ink">設定與門檻管理</h1>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-surface border border-border-subtle text-[11px] font-medium text-ink-secondary">
                離線儲存
              </span>
            </>
          )}
        </div>
      </header>

      {/* Main Content Container */}
      <main
        className={`flex-1 w-full max-w-[520px] lg:max-w-[1120px] mx-auto px-3.5 lg:px-6 pt-2 lg:pt-6 ${
          activeTab === 'calculator' ? 'mob-calc-main-pb lg:pb-10' : 'pb-24 lg:pb-10'
        }`}
      >
        {children}
      </main>

      {/* Subtle Floating Toast Feedback */}
      <div
        aria-live="polite"
        className={`fixed left-1/2 -translate-x-1/2 z-50 transition-all duration-200 pointer-events-none ${
          isKeyboardOpen ? 'bottom-4' : 'bottom-20 lg:bottom-6'
        } ${toastMessage ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}
      >
        {toastMessage && (
          <div className="px-4 py-2 rounded-full bg-ink text-white text-xs font-medium shadow-elevated whitespace-nowrap">
            {toastMessage}
          </div>
        )}
      </div>

      {/* Mobile Fixed 4-Tab Bottom Navigation Bar (auto-hides when virtual keyboard is open) */}
      <nav
        aria-label="底部功能導覽"
        className={`lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur-md border-t border-border-subtle safe-nav-pb transition-all duration-200 ease-out ${
          isKeyboardOpen
            ? 'translate-y-full opacity-0 pointer-events-none'
            : 'translate-y-0 opacity-100 pointer-events-auto'
        }`}
      >
        <div className="max-w-[520px] mx-auto px-2 pt-1 grid grid-cols-4 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative mob-nav-btn rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-[0.97] ${
                  active ? 'bg-brand-soft text-brand' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                <span className="relative inline-flex items-center justify-center">
                  <Icon className="w-[19px] h-[19px]" strokeWidth={active ? 2.25 : 1.75} />
                  {item.id === 'compare' && compareCount > 0 && (
                    <span className="absolute -top-1.5 -right-3 min-w-[16px] h-4 px-1 rounded-full bg-brand text-white text-[10px] font-mono font-bold tabular-nums inline-flex items-center justify-center">
                      {compareCount}
                    </span>
                  )}
                </span>
                <span className={`text-[11px] leading-tight ${active ? 'font-bold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
