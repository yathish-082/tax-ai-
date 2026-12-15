import React from 'react';
import { CheckCircle2, Scale } from 'lucide-react';
import { formatINR, type RegimeResult, type TaxCalculationResult } from '../types/tax';
import { RegimeComparisonChart } from './Charts';

interface ComparisonViewProps {
  calculation: TaxCalculationResult;
  darkMode: boolean;
}

function RegimeCard({
  data,
  isRecommended,
  savings,
}: {
  data: RegimeResult;
  isRecommended: boolean;
  savings: number;
}) {
  const rows = [
    { label: 'Gross Annual Income', value: formatINR(data.gross_total_income) },
    { label: 'Total Eligible Deductions', value: formatINR(data.total_deductions) },
    { label: 'Taxable Income', value: formatINR(data.taxable_income), bold: true },
    { label: 'Income Tax (Slabs + CG)', value: formatINR(data.slab_tax + data.capital_gains_tax.total_special_cg_tax) },
    { label: 'Section 87A Rebate & Relief', value: `- ${formatINR(data.rebate_87a + data.marginal_relief_87a)}` },
    { label: 'Surcharge (Net)', value: formatINR(data.surcharge) },
    { label: 'Health & Education Cess (4%)', value: formatINR(data.cess) },
  ];

  return (
    <div
      className={`rounded-2xl p-6 transition-all flex flex-col justify-between ${
        isRecommended
          ? 'bg-gradient-to-b from-slate-900 via-indigo-950 to-purple-950 text-white shadow-xl border border-indigo-700/60'
          : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-current/10">
          <div>
            <div className={`text-xs font-medium ${isRecommended ? 'text-cyan-300' : 'text-slate-500 dark:text-slate-400'}`}>
              {isRecommended ? 'Recommended Lower-Tax Regime' : 'Alternative Regime'}
            </div>
            <h3 className="font-display text-xl font-bold mt-1">{data.regime_name}</h3>
          </div>
          {isRecommended && <CheckCircle2 className="w-6 h-6 text-cyan-400 shrink-0" />}
        </div>

        <div className="divide-y divide-current/10 py-3 text-sm">
          {rows.map((r) => (
            <div key={r.label} className="py-3 flex items-center justify-between gap-4">
              <span className={isRecommended ? 'text-slate-300' : 'text-slate-600 dark:text-slate-400'}>
                {r.label}
              </span>
              <span className={`font-mono tabular-nums ${r.bold ? 'font-bold' : 'font-medium'}`}>
                {r.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="pt-4 mt-2 border-t border-current/15 flex items-end justify-between gap-4">
        <div>
          <div className={`text-xs ${isRecommended ? 'text-cyan-300' : 'text-slate-500 dark:text-slate-400'}`}>
            Final Tax Payable
          </div>
          <div className="font-mono text-3xl font-bold mt-1 tabular-nums">
            {formatINR(data.final_tax_payable)}
          </div>
        </div>
        <div className="text-right text-xs tabular-nums">
          {isRecommended ? (
            <span className="font-semibold text-emerald-400">
              Saves {formatINR(savings)}
            </span>
          ) : (
            <span className="text-slate-500 dark:text-slate-400">
              +{formatINR(savings)} higher
            </span>
          )}
          <div className={isRecommended ? 'text-slate-400 mt-0.5' : 'text-slate-400 mt-0.5'}>
            {data.effective_tax_rate}% effective rate
          </div>
        </div>
      </div>
    </div>
  );
}

export function ComparisonView({ calculation, darkMode }: ComparisonViewProps) {
  return (
    <div className="space-y-6 animate-rise">
      {/* Winner Summary */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-cyan-400">
            <Scale className="w-4 h-4" />
            <span>Regime Verdict · {calculation.fy_label}</span>
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            {calculation.recommended_regime === 'old' ? 'Old Tax Regime' : 'New Tax Regime'} saves{' '}
            <span className="font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
              {formatINR(calculation.estimated_savings)}
            </span>{' '}
            for your entered profile
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {calculation.recommendation_reason}
          </p>
        </div>
        <div className="shrink-0 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-5 py-3.5 text-right">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Estimated Tax Difference</div>
          <div className="font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {formatINR(calculation.estimated_savings)}
          </div>
        </div>
      </div>

      {/* Two Large Comparison Cards */}
      <div className="grid lg:grid-cols-2 gap-6">
        <RegimeCard
          data={calculation.old_regime}
          isRecommended={calculation.recommended_regime === 'old'}
          savings={calculation.estimated_savings}
        />
        <RegimeCard
          data={calculation.new_regime}
          isRecommended={calculation.recommended_regime === 'new'}
          savings={calculation.estimated_savings}
        />
      </div>

      {/* Visual Chart */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
        <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
          Visual Side-by-Side Regime Breakdown
        </h3>
        <RegimeComparisonChart calculation={calculation} darkMode={darkMode} />
      </div>
    </div>
  );
}
