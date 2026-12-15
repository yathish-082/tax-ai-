import React, { useState } from 'react';
import { BookmarkPlus, CheckCircle2, Info, Loader2 } from 'lucide-react';
import { formatINR, type TaxCalculationResult } from '../types/tax';

interface TaxCalculatorViewProps {
  calculation: TaxCalculationResult;
  onSaveSnapshot: (label: string) => Promise<void>;
}

export function TaxCalculatorView({ calculation, onSaveSnapshot }: TaxCalculatorViewProps) {
  const [selectedRegime, setSelectedRegime] = useState<'new' | 'old'>(calculation.recommended_regime);
  const [snapshotLabel, setSnapshotLabel] = useState('');
  const [saving, setSaving] = useState(false);

  const active = selectedRegime === 'new' ? calculation.new_regime : calculation.old_regime;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSnapshot(snapshotLabel.trim() || `${calculation.fy_label} Plan`);
      setSnapshotLabel('');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 animate-rise">
      {/* Header + Regime Switcher + Save Snapshot */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Detailed Tax Computation · {calculation.fy_label}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Step-by-step slab tax, capital gains, Section 87A rebate, marginal relief, surcharge, and 4% cess.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setSelectedRegime('new')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                selectedRegime === 'new'
                  ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-cyan-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              New Regime ({formatINR(calculation.new_regime.final_tax_payable)})
            </button>
            <button
              type="button"
              onClick={() => setSelectedRegime('old')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                selectedRegime === 'old'
                  ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-cyan-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Old Regime ({formatINR(calculation.old_regime.final_tax_payable)})
            </button>
          </div>
        </div>
      </div>

      {/* Computation Waterfall & Slab Table */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Tax Computation Steps ({active.regime_name})
          </h3>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {[
              {
                label: '1. Gross Total Income (All 5 Heads)',
                sub: `Normal Income ${formatINR(active.gross_normal_income)} + Capital Gains ${formatINR(active.capital_gains_taxable)}`,
                value: formatINR(active.gross_total_income),
              },
              {
                label: '2. Less: Eligible Exemptions & Deductions',
                sub:
                  selectedRegime === 'new'
                    ? 'Standard Deduction ₹75,000 + Employer NPS u/s 80CCD(2)'
                    : 'Standard Deduction, HRA, Section 24(b) & Chapter VI-A',
                value: `- ${formatINR(active.total_deductions)}`,
              },
              {
                label: '3. Net Taxable Income',
                sub: `Normal Slab Income: ${formatINR(active.normal_taxable_income)}`,
                value: formatINR(active.taxable_income),
                bold: true,
              },
              {
                label: '4. Income Tax on Normal Slabs',
                sub: `Marginal Slab Rate: ${active.marginal_slab_rate}%`,
                value: formatINR(active.slab_tax),
              },
              {
                label: '5. Special-Rate Capital Gains Tax',
                sub: `STCG 111A (20%): ${formatINR(active.capital_gains_tax.stcg_111a_tax)} · LTCG (12.5%): ${formatINR(
                  active.capital_gains_tax.ltcg_112a_tax + active.capital_gains_tax.ltcg_other_tax
                )}`,
                value: formatINR(active.capital_gains_tax.total_special_cg_tax),
              },
              {
                label: '6. Less: Section 87A Rebate & Marginal Relief',
                sub:
                  active.marginal_relief_87a > 0
                    ? `Marginal Relief u/s 87A applied: ${formatINR(active.marginal_relief_87a)}`
                    : 'Resident Individual normal-income rebate',
                value: `- ${formatINR(active.rebate_87a + active.marginal_relief_87a)}`,
              },
              {
                label: '7. Surcharge (Net of Marginal Relief)',
                sub:
                  active.surcharge_marginal_relief > 0
                    ? `Rate ${active.surcharge_rate_percent}% · Relief: ${formatINR(active.surcharge_marginal_relief)}`
                    : `Applicable rate: ${active.surcharge_rate_percent}%`,
                value: formatINR(active.surcharge),
              },
              {
                label: '8. Health & Education Cess (4%)',
                sub: '4% on Income Tax after Rebate + Surcharge',
                value: formatINR(active.cess),
              },
            ].map((row) => (
              <div key={row.label} className="py-3 flex items-start justify-between gap-4">
                <div>
                  <div className={row.bold ? 'font-semibold text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'}>
                    {row.label}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{row.sub}</div>
                </div>
                <div
                  className={`font-mono tabular-nums shrink-0 ${
                    row.bold
                      ? 'font-bold text-slate-900 dark:text-white'
                      : 'font-medium text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {row.value}
                </div>
              </div>
            ))}

            <div className="pt-4 flex items-center justify-between">
              <div>
                <div className="font-display text-base font-bold text-indigo-700 dark:text-cyan-400">
                  Final Tax Payable
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  Effective Rate: {active.effective_tax_rate}% · Monthly Equivalent: {formatINR(active.monthly_tax_equivalent)}
                </div>
              </div>
              <div className="font-mono text-2xl font-bold text-indigo-700 dark:text-cyan-400 tabular-nums">
                {formatINR(active.final_tax_payable)}
              </div>
            </div>
          </div>
        </div>

        {/* Slab-by-Slab Breakdown + Save Snapshot */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Slab-by-Slab Tax Breakdown
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Applied to normal taxable income of {formatINR(active.normal_taxable_income)}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-950/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-6 font-medium">Income Slab</th>
                    <th className="py-3 px-4 font-medium text-right">Rate</th>
                    <th className="py-3 px-4 font-medium text-right">Taxable Amount</th>
                    <th className="py-3 px-6 font-medium text-right">Slab Tax</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                  {active.slab_breakdown.map((s) => (
                    <tr key={s.slab}>
                      <td className="py-3 px-6 font-sans text-slate-800 dark:text-slate-200">{s.slab}</td>
                      <td className="py-3 px-4 text-right text-slate-500 dark:text-slate-400">{s.rate_percent}%</td>
                      <td className="py-3 px-4 text-right text-slate-800 dark:text-slate-200">
                        {formatINR(s.taxable_amount)}
                      </td>
                      <td className="py-3 px-6 text-right font-semibold text-slate-900 dark:text-white">
                        {formatINR(s.tax)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <form
            onSubmit={handleSave}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Save Calculation Snapshot to History
            </h3>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={snapshotLabel}
                onChange={(e) => setSnapshotLabel(e.target.value)}
                placeholder="e.g., With Full 80C + NPS Contribution"
                className="flex-1 px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-600 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <BookmarkPlus className="w-4 h-4" />}
                <span>Save Snapshot</span>
              </button>
            </div>
          </form>

          <div className="rounded-2xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <Info className="w-4 h-4 text-indigo-600 dark:text-cyan-400" />
              <span>Calculation Assumptions & Statutory Notes</span>
            </div>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              {calculation.assumptions.map((a) => (
                <li key={a} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <span>{a}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
