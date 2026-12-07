import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, RotateCcw, Smartphone, Upload } from 'lucide-react';
import type {
  BackupPayload,
  CategoryThresholds,
  CurrencyCode,
  FxRates,
  ProductCategory,
} from '../types/protein';
import { BENCHMARK_SURVEY_DATE } from '../data/hkBenchmarks';
import { CURRENCY_OPTIONS } from '../lib/units';
import { createBackupPayload, parseAndValidateBackup } from '../lib/backup';
import { isIosNonStandalone } from '../hooks/useKeyboardState';
import { CategoryPills } from './CategoryPills';

export interface SettingsSheetProps {
  readonly initialCategory?: ProductCategory;
  readonly fxRates: FxRates;
  readonly customThresholds: Partial<Record<ProductCategory, CategoryThresholds>>;
  readonly getThresholds: (category: ProductCategory) => CategoryThresholds;
  readonly onSaveThresholds: (category: ProductCategory, thresholds: CategoryThresholds) => void;
  readonly onResetThresholds: (category: ProductCategory) => void;
  readonly onSaveFxRates: (fxRates: FxRates) => void;
  readonly onResetFxRates: () => void;
  readonly onImportBackup: (payload: BackupPayload) => void;
}

export function SettingsSheet({
  initialCategory = 'wpc',
  fxRates,
  customThresholds,
  getThresholds,
  onSaveThresholds,
  onResetThresholds,
  onSaveFxRates,
  onResetFxRates,
  onImportBackup,
}: SettingsSheetProps) {
  const [editCat, setEditCat] = useState<ProductCategory>(initialCategory);
  const [draftThresholds, setDraftThresholds] = useState<Record<keyof CategoryThresholds, string>>({
    bestMax: '',
    cheapMax: '',
    averageMax: '',
    expensiveMax: '',
    median: '',
  });
  const [thresholdError, setThresholdError] = useState<string | null>(null);
  const [thresholdSavedMsg, setThresholdSavedMsg] = useState(false);

  const [draftFx, setDraftFx] = useState<Record<CurrencyCode, string>>({
    HKD: '1',
    USD: String(fxRates.USD),
    GBP: String(fxRates.GBP),
    TWD: String(fxRates.TWD),
    JPY: String(fxRates.JPY),
  });

  const [copiedJson, setCopiedJson] = useState(false);
  const [importText, setImportText] = useState('');
  const [importStatus, setImportStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const showIosTip = isIosNonStandalone();

  useEffect(() => {
    setEditCat(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    const t = getThresholds(editCat);
    setDraftThresholds({
      bestMax: t.bestMax.toFixed(2),
      cheapMax: t.cheapMax.toFixed(2),
      averageMax: t.averageMax.toFixed(2),
      expensiveMax: t.expensiveMax.toFixed(2),
      median: t.median.toFixed(2),
    });
    setThresholdError(null);
    setThresholdSavedMsg(false);
  }, [editCat, getThresholds]);

  useEffect(() => {
    setDraftFx({
      HKD: '1',
      USD: String(fxRates.USD),
      GBP: String(fxRates.GBP),
      TWD: String(fxRates.TWD),
      JPY: String(fxRates.JPY),
    });
  }, [fxRates]);

  const handleApplyThresholds = () => {
    const bestMax = Number(draftThresholds.bestMax);
    const cheapMax = Number(draftThresholds.cheapMax);
    const averageMax = Number(draftThresholds.averageMax);
    const expensiveMax = Number(draftThresholds.expensiveMax);
    const median = Number(draftThresholds.median);

    if (
      ![bestMax, cheapMax, averageMax, expensiveMax, median].every(
        (n) => Number.isFinite(n) && n > 0
      )
    ) {
      setThresholdError('所有門檻必須為大於 0 的數字。');
      return;
    }
    if (!(bestMax < cheapMax && cheapMax < averageMax && averageMax < expensiveMax)) {
      setThresholdError('門檻必須由小至大遞增（極抵 < 便宜 < 平均 < 偏貴）。');
      return;
    }
    setThresholdError(null);
    onSaveThresholds(editCat, { bestMax, cheapMax, averageMax, expensiveMax, median });
    setThresholdSavedMsg(true);
    window.setTimeout(() => setThresholdSavedMsg(false), 1800);
  };

  const handleSaveFx = () => {
    const next: FxRates = { ...fxRates, HKD: 1 };
    for (const code of CURRENCY_OPTIONS) {
      if (code === 'HKD') continue;
      const n = Number(draftFx[code]);
      if (Number.isFinite(n) && n > 0) {
        next[code] = n;
      }
    }
    onSaveFxRates(next);
  };

  const handleExportDownload = () => {
    const payload = createBackupPayload(customThresholds, fxRates);
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `protein-cp-settings-${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyJson = async () => {
    const payload = createBackupPayload(customThresholds, fxRates);
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload));
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 2000);
    } catch {
      setImportStatus({ type: 'err', msg: '瀏覽器不允許自動複製，請改用「匯出 JSON」。' });
    }
  };

  const processImportText = (rawText: string) => {
    const parsed = parseAndValidateBackup(rawText);
    if (!parsed.ok) {
      setImportStatus({ type: 'err', msg: parsed.error });
      return;
    }
    onImportBackup(parsed.data);
    setImportText('');
    setImportStatus({
      type: 'ok',
      msg: '已還原自訂門檻與外幣匯率設定。',
    });
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        processImportText(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Desktop Heading */}
      <div className="hidden lg:block">
        <h1 className="text-xl font-bold tracking-[-0.02em] text-ink">設定與門檻管理</h1>
        <p className="text-xs text-ink-secondary mt-1">
          所有自訂門檻、外幣匯率與比較清單均自動儲存在本機瀏覽器，支援離線使用與 JSON 備份還原。
        </p>
      </div>

      {showIosTip && (
        <div className="rounded-2xl bg-brand-soft border border-brand/20 p-3.5 flex items-start gap-3 text-xs text-brand leading-relaxed">
          <div className="w-8 h-8 rounded-xl bg-surface flex items-center justify-center shrink-0">
            <Smartphone className="w-4 h-4 text-brand" strokeWidth={2} />
          </div>
          <div>
            <strong>建議加入主畫面：</strong>在 Safari 點「分享 → 加入主畫面」即可全螢幕離線使用並永久保留自訂設定。
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
        {/* Left Column (7 cols on Desktop): Custom Threshold Editor */}
        <section className="lg:col-span-7 bg-surface border border-border-subtle rounded-2xl p-4 sm:p-5 shadow-card space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-ink">自訂平／貴門檻 (HK$/g)</h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                針對五大蛋白質分類微調五段基準線與中位數。
              </p>
            </div>
            <button
              type="button"
              onClick={() => onResetThresholds(editCat)}
              className="shrink-0 h-8 px-2.5 rounded-lg text-xs font-semibold text-brand hover:bg-brand-soft flex items-center gap-1 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={2} />
              還原 {BENCHMARK_SURVEY_DATE}
            </button>
          </div>

          <CategoryPills
            activeCategory={editCat}
            onChange={setEditCat}
            ariaLabel="選擇欲編輯門檻的分類"
          />

          <div className="grid grid-cols-2 gap-3 text-xs">
            {(
              [
                ['bestMax', '極抵上限 (<)', false],
                ['cheapMax', '便宜上限 (<)', false],
                ['averageMax', '平均上限 (≤)', false],
                ['expensiveMax', '偏貴上限 (≤)', false],
                ['median', '香港中位數', true],
              ] as const
            ).map(([key, label, fullSpan]) => (
              <label key={key} className={`block ${fullSpan ? 'col-span-2' : ''}`}>
                <span className="text-ink-secondary font-semibold block mb-1.5">{label}</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={draftThresholds[key]}
                  onChange={(e) =>
                    setDraftThresholds((prev) => ({ ...prev, [key]: e.target.value }))
                  }
                  className="w-full h-11 px-3.5 rounded-xl bg-surface-subtle text-sm font-mono font-bold text-ink tabular-nums border border-transparent focus:border-brand focus:bg-surface focus:outline-none transition-colors"
                />
              </label>
            ))}
          </div>

          {thresholdError && (
            <p className="text-xs font-medium text-tier-overpriced bg-tier-overpriced-bg px-3 py-2 rounded-xl">
              {thresholdError}
            </p>
          )}

          <button
            type="button"
            onClick={handleApplyThresholds}
            className="w-full h-11 rounded-xl bg-brand hover:bg-brand-hover text-white text-sm font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-[0.98]"
          >
            {thresholdSavedMsg ? (
              <>
                <Check className="w-4 h-4" strokeWidth={2.4} />
                已套用自訂門檻
              </>
            ) : (
              '套用此分類門檻'
            )}
          </button>
        </section>

        {/* Right Column (5 cols on Desktop): FX Rates + Backup */}
        <div className="lg:col-span-5 space-y-4">
          {/* FX Rates */}
          <section className="bg-surface border border-border-subtle rounded-2xl p-4 sm:p-5 shadow-card space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-ink">外幣換算匯率（兌 HKD）</h2>
              <button
                type="button"
                onClick={onResetFxRates}
                className="text-xs font-semibold text-brand hover:underline flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                還原預設
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              {CURRENCY_OPTIONS.filter((c) => c !== 'HKD').map((code) => (
                <label key={code} className="block">
                  <span className="text-ink-secondary font-semibold block mb-1.5">
                    1 {code} = HK$
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={draftFx[code]}
                    onChange={(e) => setDraftFx((prev) => ({ ...prev, [code]: e.target.value }))}
                    onBlur={handleSaveFx}
                    className="w-full h-10 px-3 rounded-xl bg-surface-subtle text-sm font-mono font-bold text-ink tabular-nums border border-transparent focus:border-brand focus:bg-surface focus:outline-none transition-colors"
                  />
                </label>
              ))}
            </div>
          </section>

          {/* Settings JSON Backup & Restore */}
          <section className="bg-surface border border-border-subtle rounded-2xl p-4 sm:p-5 shadow-card space-y-3.5">
            <div>
              <h2 className="text-sm font-bold text-ink">設定備份與還原</h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                匯出自訂平／貴門檻與匯率設定，換機時一鍵還原。
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleExportDownload}
                className="h-10 rounded-xl bg-surface-subtle hover:bg-surface-hover text-ink text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-brand" strokeWidth={2} />
                匯出 JSON
              </button>
              <button
                type="button"
                onClick={handleCopyJson}
                className="h-10 rounded-xl bg-surface-subtle hover:bg-surface-hover text-ink text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                {copiedJson ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-brand" strokeWidth={2.4} />
                    已複製
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-brand" strokeWidth={2} />
                    複製備份碼
                  </>
                )}
              </button>
            </div>

            <div className="pt-3 border-t border-border-subtle/70 space-y-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileImport}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-10 rounded-xl border border-border-strong hover:bg-surface-subtle text-xs font-semibold text-ink flex items-center justify-center gap-1.5 transition-colors"
              >
                <Upload className="w-3.5 h-3.5 text-brand" strokeWidth={2} />
                選擇 JSON 檔匯入
              </button>

              <textarea
                rows={2}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder="或直接貼上備份 JSON 文字…"
                className="w-full p-3 rounded-xl bg-surface-subtle text-xs font-mono text-ink border border-transparent focus:border-brand focus:bg-surface focus:outline-none transition-colors"
              />

              {importText.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => processImportText(importText)}
                  className="w-full h-10 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-semibold transition-colors"
                >
                  確認貼上還原
                </button>
              )}

              {importStatus && (
                <p
                  className={`text-xs font-medium px-3 py-2 rounded-xl ${
                    importStatus.type === 'ok'
                      ? 'bg-brand-soft text-brand'
                      : 'bg-tier-overpriced-bg text-tier-overpriced'
                  }`}
                >
                  {importStatus.msg}
                </p>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Copyright Footer */}
      <footer className="pt-2 pb-1 text-center space-y-0.5">
        <p className="text-xs font-semibold text-ink-secondary">
          © 2026 staria. All Rights Reserved.
        </p>
        <p className="text-[11px] text-ink-muted">
          蛋白 CP · HK · 僅供個人非商業使用，未經授權禁止複製或商用
        </p>
      </footer>
    </div>
  );
}
