import type { BenchmarkEvaluation, CategoryThresholds } from '../types/protein';

export interface RatingScaleBarProps {
  readonly thresholds: CategoryThresholds;
  readonly evaluation: BenchmarkEvaluation | null;
}

const SEGMENTS = [
  { key: 'best', label: '極抵', barClass: 'bg-tier-best', activeTextClass: 'text-tier-best font-bold' },
  { key: 'cheap', label: '便宜', barClass: 'bg-tier-cheap', activeTextClass: 'text-tier-cheap font-bold' },
  { key: 'average', label: '平均', barClass: 'bg-tier-average', activeTextClass: 'text-tier-average font-bold' },
  { key: 'expensive', label: '偏貴', barClass: 'bg-tier-expensive', activeTextClass: 'text-tier-expensive font-bold' },
  { key: 'overpriced', label: '超貴', barClass: 'bg-tier-overpriced', activeTextClass: 'text-tier-overpriced font-bold' },
] as const;

export function RatingScaleBar({ thresholds, evaluation }: RatingScaleBarProps) {
  return (
    <div className="w-full">
      <div className="relative pt-1.5 pb-0.5 lg:pt-2 lg:pb-1">
        <div className="grid grid-cols-5 gap-1 h-1.5 lg:h-2 rounded-full overflow-hidden">
          {SEGMENTS.map((seg) => {
            const isActive = evaluation?.tier === seg.key;
            return (
              <div
                key={seg.key}
                className={`h-full first:rounded-l-full last:rounded-r-full transition-opacity duration-200 ${seg.barClass} ${
                  evaluation ? (isActive ? 'opacity-100' : 'opacity-30') : 'opacity-45'
                }`}
              />
            );
          })}
        </div>

        {evaluation && (
          <div
            className="absolute top-0.5 -translate-x-1/2 transition-all duration-300 ease-out"
            style={{ left: `${evaluation.scalePositionPercent}%` }}
            aria-hidden="true"
          >
            <div
              className="w-3.5 h-3.5 lg:w-4.5 lg:h-4.5 rounded-full bg-surface border-[2.5px] lg:border-[3px] shadow-xs"
              style={{ borderColor: evaluation.color }}
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-5 text-[10px] lg:text-[11px] text-ink-secondary mt-0.5 lg:mt-1 leading-tight">
        {SEGMENTS.map((seg, index) => {
          const isActive = evaluation?.tier === seg.key;
          const alignClass =
            index === 0 ? 'text-left' : index === SEGMENTS.length - 1 ? 'text-right' : 'text-center';
          return (
            <span
              key={seg.key}
              className={`${alignClass} ${isActive ? seg.activeTextClass : 'font-medium'}`}
            >
              {seg.label}
            </span>
          );
        })}
      </div>

      <div className="relative h-3 lg:h-4 text-[9.5px] lg:text-[10px] font-mono text-ink-muted tabular-nums leading-none mt-0.5 lg:mt-1">
        <span className="absolute left-[20%] -translate-x-1/2">${thresholds.bestMax.toFixed(2)}</span>
        <span className="absolute left-[40%] -translate-x-1/2">${thresholds.cheapMax.toFixed(2)}</span>
        <span className="absolute left-[60%] -translate-x-1/2">${thresholds.averageMax.toFixed(2)}</span>
        <span className="absolute left-[80%] -translate-x-1/2">${thresholds.expensiveMax.toFixed(2)}</span>
      </div>
    </div>
  );
}
