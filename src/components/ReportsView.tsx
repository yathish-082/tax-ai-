import React, { useState } from 'react';
import { Download, FilePlus2, Loader2, Trash2, GitCompare } from 'lucide-react';
import {
  formatINR,
  type TaxCalculationSnapshot,
  type TaxReportRecord,
} from '../types/tax';
import { downloadTaxReportPdf } from '../utils/pdfReport';

interface ReportsViewProps {
  reports: TaxReportRecord[];
  calculations: TaxCalculationSnapshot[];
  financialYear: string;
  onGenerateReport: (title: string) => Promise<void>;
  onDeleteCalculation: (id: number) => Promise<void>;
}

export function ReportsView({
  reports,
  calculations,
  financialYear,
  onGenerateReport,
  onDeleteCalculation,
}: ReportsViewProps) {
  const [title, setTitle] = useState('');
  const [generating, setGenerating] = useState(false);
  const [compareA, setCompareA] = useState<number | ''>('');
  const [compareB, setCompareB] = useState<number | ''>('');

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setGenerating(true);
    try {
      await onGenerateReport(title.trim() || `Tax Plan Report — FY ${financialYear}`);
      setTitle('');
    } finally {
      setGenerating(false);
    }
  }

  const calcA = calculations.find((c) => c.id === compareA);
  const calcB = calculations.find((c) => c.id === compareB);

  return (
    <div className="space-y-6 animate-rise">
      {/* Generate PDF Report */}
      <form
        onSubmit={handleGenerate}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Tax Reports & Scenario History
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Generate downloadable PDF reports and compare saved calculations side-by-side.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={`Report title (e.g. FY ${financialYear} Final Plan)`}
            className="sm:w-64 px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
          />
          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-indigo-700 to-purple-700 hover:from-indigo-600 hover:to-purple-600 transition-all disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <FilePlus2 className="w-4 h-4" />}
            <span>Generate & Save Report</span>
          </button>
        </div>
      </form>

      {/* Saved Reports List */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Generated PDF Reports
          </h3>
        </div>
        {reports.length === 0 ? (
          <div className="px-6 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
            No saved reports yet. Click "Generate & Save Report" above to create and download a PDF tax summary.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {reports.map((rep) => {
              const calc = rep.summary.calculation;
              return (
                <div
                  key={rep.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {rep.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      {rep.summary.fyLabel} · Gross {formatINR(calc.income_summary.gross_total_income)} · Recommended:{' '}
                      {calc.recommended_regime === 'old' ? 'Old Regime' : 'New Regime'} (Saves{' '}
                      {formatINR(calc.estimated_savings)})
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadTaxReportPdf(rep)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-indigo-50 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <Download className="w-4 h-4 text-indigo-600 dark:text-cyan-400" />
                    <span>Download PDF</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Compare Two Saved Calculations */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <GitCompare className="w-4 h-4 text-indigo-600 dark:text-cyan-400" />
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Compare Saved Calculations
            </h3>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:w-[420px]">
            <select
              value={compareA}
              onChange={(e) => setCompareA(e.target.value ? Number(e.target.value) : '')}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              aria-label="Select Scenario A"
            >
              <option value="">Select Scenario A</option>
              {calculations.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} ({c.financial_year})
                </option>
              ))}
            </select>
            <select
              value={compareB}
              onChange={(e) => setCompareB(e.target.value ? Number(e.target.value) : '')}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              aria-label="Select Scenario B"
            >
              <option value="">Select Scenario B</option>
              {calculations.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} ({c.financial_year})
                </option>
              ))}
            </select>
          </div>
        </div>

        {calcA && calcB ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-3 px-4 font-medium">Metric</th>
                  <th className="py-3 px-4 font-medium text-right">{calcA.label}</th>
                  <th className="py-3 px-4 font-medium text-right">{calcB.label}</th>
                  <th className="py-3 px-4 font-medium text-right">Difference (B − A)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                {[
                  ['Gross Income', calcA.gross_income, calcB.gross_income],
                  ['Old Regime Tax', calcA.old_tax, calcB.old_tax],
                  ['New Regime Tax', calcA.new_tax, calcB.new_tax],
                  ['Lowest Payable Tax', Math.min(calcA.old_tax, calcA.new_tax), Math.min(calcB.old_tax, calcB.new_tax)],
                ].map(([label, a, b]) => {
                  const diff = Number(b) - Number(a);
                  return (
                    <tr key={String(label)}>
                      <td className="py-3 px-4 font-sans font-medium text-slate-800 dark:text-slate-200">{label}</td>
                      <td className="py-3 px-4 text-right">{formatINR(Number(a))}</td>
                      <td className="py-3 px-4 text-right">{formatINR(Number(b))}</td>
                      <td
                        className={`py-3 px-4 text-right font-semibold ${
                          diff < 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {diff >= 0 ? '+' : ''}
                        {formatINR(diff)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Select two saved calculation snapshots above to compare their tax outcomes side-by-side.
          </p>
        )}
      </div>

      {/* All Saved Calculation Snapshots */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Saved Calculation Snapshots
          </h3>
        </div>
        {calculations.length === 0 ? (
          <div className="px-6 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
            No snapshots saved yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-6 font-medium">Scenario</th>
                  <th className="py-3 px-4 font-medium">FY</th>
                  <th className="py-3 px-4 font-medium text-right">Gross Income</th>
                  <th className="py-3 px-4 font-medium text-right">Old Tax</th>
                  <th className="py-3 px-4 font-medium text-right">New Tax</th>
                  <th className="py-3 px-4 font-medium text-right">Best Regime</th>
                  <th className="py-3 px-6 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {calculations.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 px-6 font-medium text-slate-900 dark:text-white">{c.label}</td>
                    <td className="py-3 px-4 font-mono text-slate-500">{c.financial_year}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{formatINR(c.gross_income)}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{formatINR(c.old_tax)}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{formatINR(c.new_tax)}</td>
                    <td className="py-3 px-4 text-right font-semibold text-indigo-700 dark:text-cyan-400">
                      {c.recommended_regime === 'old' ? 'Old' : 'New'}
                    </td>
                    <td className="py-3 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteCalculation(c.id)}
                        aria-label={`Delete ${c.label}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
