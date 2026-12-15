import React from 'react';
import { ShieldAlert, TrendingDown, ArrowRight } from 'lucide-react';
import { formatINR, type OptimizationResult } from '../types/tax';
import { OptimizationComparisonChart } from './Charts';

interface OptimizationViewProps {
  optimization: OptimizationResult;
  darkMode: boolean;
  onGoToDeductions: () => void;
}

export function OptimizationView({ optimization, darkMode, onGoToDeductions }: OptimizationViewProps) {
  return (
    <div className="space-y-6 animate-rise">
      {/* Before vs After Summary */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-purple-950 text-white p-6 flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
              <TrendingDown className="w-4 h-4" />
              <span>Tax Optimisation Engine · FY {optimization.financial_year}</span>
            </div>
            <h2 className="font-display text-2xl font-bold mt-2">
              {formatINR(optimization.total_potential_additional_savings)}
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Additional estimated tax reduction if all eligible unused deductions are utilized.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/10 text-xs">
            <div>
              <div className="text-slate-400">Current Best Tax</div>
              <div className="font-mono text-lg font-bold text-white mt-0.5 tabular-nums">
                {formatINR(optimization.before_optimization.lowest_tax)}
              </div>
              <div className="text-slate-400 mt-0.5">
                {optimization.before_optimization.recommended_regime === 'old' ? 'Old Regime' : 'New Regime'}
              </div>
            </div>
            <div>
              <div className="text-cyan-300">Optimised Best Tax</div>
              <div className="font-mono text-lg font-bold text-emerald-400 mt-0.5 tabular-nums">
                {formatINR(optimization.after_optimization.lowest_tax)}
              </div>
              <div className="text-slate-300 mt-0.5">
                {optimization.after_optimization.recommended_regime === 'old' ? 'Old Regime' : 'New Regime'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToDeductions}
            className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 transition-colors cursor-pointer"
          >
            <span>Adjust Deductions to Test Scenarios</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
            Before vs After Eligible Deductions
          </h3>
          <OptimizationComparisonChart optimization={optimization} darkMode={darkMode} />
        </div>
      </div>

      {/* Opportunities List */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div>
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Unused Eligible Deduction Opportunities
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Statutory limits, current utilization, and tax impact computed deterministically by the Python engine.
          </p>
        </div>

        {optimization.opportunities.length === 0 ? (
          <div className="p-6 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs text-slate-600 dark:text-slate-400 text-center">
            No unused capped deduction headroom detected for your current profile.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {optimization.opportunities.map((opp) => {
              const pct =
                opp.statutory_limit > 0
                  ? Math.min(100, Math.round((opp.current_amount / opp.statutory_limit) * 100))
                  : 0;
              return (
                <div key={opp.section} className="py-5 first:pt-1 last:pb-1 grid lg:grid-cols-12 gap-4 items-center">
                  <div className="lg:col-span-6 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs text-indigo-700 dark:text-cyan-400 font-semibold">
                      <span>{opp.section}</span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-500 dark:text-slate-400 font-normal">
                        {opp.applicable_regimes.includes('new')
                          ? 'Eligible in New & Old Regimes'
                          : 'Old Regime Only'}
                      </span>
                    </div>
                    <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {opp.title}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {opp.eligibility} {opp.suitability_note}
                    </p>
                  </div>

                  <div className="lg:col-span-4 space-y-1.5">
                    <div className="flex justify-between text-xs font-mono tabular-nums">
                      <span className="text-slate-500 dark:text-slate-400">
                        Used: {formatINR(opp.current_amount)}
                      </span>
                      <span className="text-slate-900 dark:text-white font-semibold">
                        Limit: {formatINR(opp.statutory_limit)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-cyan-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      Unused headroom: {formatINR(opp.unused_headroom)}
                    </div>
                  </div>

                  <div className="lg:col-span-2 lg:text-right">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Old Regime Saving</div>
                    <div className="font-mono text-base font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {formatINR(opp.estimated_old_regime_tax_saved)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Suitability Disclaimer */}
      <div className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/50 p-5 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
          {optimization.disclaimer}
        </p>
      </div>
    </div>
  );
}
