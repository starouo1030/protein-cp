import type { ProductCategory } from '../types/protein';
import { CATEGORY_META, CATEGORY_ORDER } from '../data/hkBenchmarks';

export interface CategoryPillsProps {
  readonly activeCategory: ProductCategory;
  readonly onChange: (category: ProductCategory) => void;
  readonly ariaLabel?: string;
}

export function CategoryPills({
  activeCategory,
  onChange,
  ariaLabel = '基準分類',
}: CategoryPillsProps) {
  return (
    <div aria-label={ariaLabel} className="-mx-3.5 px-3.5 lg:mx-0 lg:px-0 overflow-x-auto no-scrollbar">
      <div className="flex items-center gap-2 w-max lg:flex-wrap lg:w-auto">
        {CATEGORY_ORDER.map((catId) => {
          const active = activeCategory === catId;
          return (
            <button
              key={catId}
              type="button"
              onClick={() => onChange(catId)}
              aria-pressed={active}
              className={`mob-pill-h lg:h-9 px-3 lg:px-3.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all active:scale-[0.98] ${
                active
                  ? 'bg-brand text-white shadow-xs'
                  : 'bg-surface text-ink-secondary border border-border-subtle hover:border-border-strong hover:text-ink'
              }`}
            >
              {CATEGORY_META[catId].shortLabel}
            </button>
          );
        })}
      </div>
    </div>
  );
}
