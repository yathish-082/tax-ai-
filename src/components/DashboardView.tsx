import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Bot,
  Calculator,
  FileText,
  IndianRupee,
  Layers,
  Scale,
  TrendingDown,
  Wallet,
} from 'lucide-react';
import {
  formatINR,
  type OptimizationResult,
  type TaxCalculationResult,
  type TaxCalculationSnapshot,
} from '../types/tax';
import { IncomeDistributionChart, RegimeComparisonChart } from './Charts';

interface DashboardViewProps {
  calculation: TaxCalculationResult;
  optimization: OptimizationResult;
  history: TaxCalculationSnapshot[];
  darkMode: boolean;
  onNavigate: (tab: string) => void;
  onLoadSample: () => Promise<void>;
}

function useAnimatedNumber(target: number) {
  const [display, setDisplay] = useState(target);
  useEffect(() => {
    const start = display;
    const diff = target - start;
    if (Math.abs(diff) < 1) {
      setDisplay(target);
      return;
    }
    const duration = 260;
    const startTime = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(start + diff * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return display;
}

export function DashboardView({
  calculation,
  optimization,
  history,
  darkMode,
  onNavigate,
  onLoadSample,
}: DashboardViewProps) {
  const bestRegime = calculation.recommended_regime === 'old' ? calculation.old_regime : calculation.new_regime;
  const grossAnimated = useAnimatedNumber(calculation.income_summary.gross_total_income);
  const taxAnimated = useAnimatedNumber(bestRegime.final_tax_payable);
  const savingsAnimated = useAnimatedNumber(
    calculation.estimated_savings + optimization.total_potential_additional_savings
  );

  const hasIncome = calculation.income_summary.gross_total_income > 0;

  return (
    <div className="space-y-6 animate-rise">
      {!hasIncome && (
        <div className="rounded-2xl bg-gradient-to-r from-indigo-900 to-purple-900 text-white p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold">Welcome to Your Tax Workspace</h2>
            <p className="text-sm text-indigo-100 mt-1">
              Enter your income details to run live FY 2025-26 tax calculations, or load our sample Indian taxpayer profile.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onLoadSample}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-cyan-400 text-slate-950 hover:bg-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              Load Sample Data
            </button>
            <button
              type="button"
              onClick={() => onNavigate('income')}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-white/25 hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
            >
              Enter Income
            </button>
          </div>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Total Annual Income</span>
            <IndianRupee className="w-4 h-4 text-indigo-600 dark:text-cyan-400" />
          </div>
          <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white mt-2.5 tabular-nums">
            {formatINR(grossAnimated)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            {calculation.fy_label} · All 5 Heads
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Estimated Tax Liability</span>
            <Wallet className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          </div>
          <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white mt-2.5 tabular-nums">
            {formatINR(taxAnimated)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums">
            {bestRegime.effective_tax_rate}% effective · {formatINR(bestRegime.monthly_tax_equivalent)}/mo
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Potential Tax Savings</span>
            <TrendingDown className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-2.5 tabular-nums">
            {formatINR(savingsAnimated)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums">
            {formatINR(calculation.estimated_savings)} regime + {formatINR(optimization.total_potential_additional_savings)} opt.
          </div>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-purple-950 text-white p-5">
          <div className="flex items-center justify-between text-xs text-cyan-300">
            <span>Recommended Tax Regime</span>
            <Scale className="w-4 h-4 text-cyan-300" />
          </div>
          <div className="font-display text-xl font-bold mt-2.5">
            {calculation.recommended_regime === 'old' ? 'Old Tax Regime' : 'New Tax Regime'}
          </div>
          <div className="text-xs text-slate-300 mt-1.5 tabular-nums">
            Saves {formatINR(calculation.estimated_savings)} vs alternative
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Income Distribution
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Breakdown across Salary, Property, Capital Gains & Interest
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('income')}
              className="text-xs font-semibold text-indigo-700 dark:text-cyan-400 hover:underline cursor-pointer whitespace-nowrap"
            >
              Edit Income
            </button>
          </div>
          <IncomeDistributionChart calculation={calculation} darkMode={darkMode} />
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Old vs New Regime Comparison
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Deductions, Taxable Income, and Final Tax Payable ({calculation.fy_label})
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('comparison')}
              className="text-xs font-semibold text-indigo-700 dark:text-cyan-400 hover:underline cursor-pointer whitespace-nowrap"
            >
              Full Comparison
            </button>
          </div>
          <RegimeComparisonChart calculation={calculation} darkMode={darkMode} />
        </div>
      </div>

      {/* Quick Actions & Personalised Insights */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Quick Actions
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">Jump directly to planning tools</span>
          </div>
          <div className="grid sm:grid-cols-2 gap-3.5">
            {[
              {
                id: 'deductions',
                title: 'Manage Deductions',
                desc: 'Update 80C, 80D, NPS & HRA calculator',
                icon: Layers,
              },
              {
                id: 'calculator',
                title: 'Step-by-Step Tax Breakdown',
                desc: 'Inspect slabs, 87A rebate & 4% cess',
                icon: Calculator,
              },
              {
                id: 'advisor',
                title: 'Ask AI Tax Advisor',
                desc: 'Contextual rules & planning Q&A',
                icon: Bot,
              },
              {
                id: 'reports',
                title: 'Export PDF Tax Report',
                desc: 'Save snapshot & download summary',
                icon: FileText,
              },
            ].map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.id}
                  type="button"
                  onClick={() => onNavigate(action.id)}
                  className="group flex items-start justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-cyan-500/60 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all text-left cursor-pointer"
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-cyan-400">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {action.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {action.desc}
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-cyan-400 shrink-0" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Personalised Tax Insights
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {calculation.recommendation_reason}
          </p>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800 pt-2">
            {optimization.opportunities.slice(0, 3).map((opp) => (
              <div key={opp.section} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 dark:text-white truncate">{opp.section}</div>
                  <div className="text-slate-500 dark:text-slate-400 truncate">
                    Unused headroom: {formatINR(opp.unused_headroom)}
                  </div>
                </div>
                <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400 shrink-0 tabular-nums">
                  Save {formatINR(opp.estimated_old_regime_tax_saved)} (Old)
                </span>
              </div>
            ))}
            {optimization.opportunities.length === 0 && (
              <div className="py-3 text-xs text-slate-500 dark:text-slate-400">
                All major capped deductions are fully utilized or New Regime yields optimal savings.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Calculations Table */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Recent Saved Calculations
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Historical tax snapshots persisted in SQLite
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="text-xs font-semibold text-indigo-700 dark:text-cyan-400 hover:underline cursor-pointer whitespace-nowrap"
          >
            View Reports & History
          </button>
        </div>

        {history.length === 0 ? (
          <div className="px-6 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
            No saved calculation snapshots yet. Save a calculation from the Tax Calculator or Reports page.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-6 font-medium">Scenario</th>
                  <th className="py-3 px-4 font-medium">FY</th>
                  <th className="py-3 px-4 font-medium text-right">Gross Income</th>
                  <th className="py-3 px-4 font-medium text-right">Old Regime Tax</th>
                  <th className="py-3 px-4 font-medium text-right">New Regime Tax</th>
                  <th className="py-3 px-6 font-medium text-right">Recommended</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {history.slice(0, 5).map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-6 font-medium text-slate-900 dark:text-white">{row.label}</td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400 font-mono">{row.financial_year}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-200">
                      {formatINR(row.gross_income)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {formatINR(row.old_tax)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {formatINR(row.new_tax)}
                    </td>
                    <td className="py-3 px-6 text-right font-semibold text-indigo-700 dark:text-cyan-400">
                      {row.recommended_regime === 'old' ? 'Old Regime' : 'New Regime'}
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
