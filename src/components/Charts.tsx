import React from 'react';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
} from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';
import { formatCompactINR, formatINR, type TaxCalculationResult, type OptimizationResult } from '../types/tax';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title);

export function IncomeDistributionChart({
  calculation,
  darkMode,
}: {
  calculation: TaxCalculationResult;
  darkMode: boolean;
}) {
  const inc = calculation.income_summary;
  const segments = [
    { label: 'Salary', value: inc.salary_income, color: '#4F46E5' },
    { label: 'House Property', value: inc.house_property_income, color: '#06B6D4' },
    { label: 'Business / Prof.', value: inc.business_income, color: '#7C3AED' },
    { label: 'Capital Gains', value: inc.capital_gains.total, color: '#F59E0B' },
    { label: 'Interest', value: inc.interest_income.total, color: '#10B981' },
    { label: 'Other Income', value: inc.other_income, color: '#EC4899' },
  ].filter((s) => s.value > 0);

  const hasData = segments.length > 0;
  const chartData = {
    labels: hasData ? segments.map((s) => s.label) : ['No Income Entered'],
    datasets: [
      {
        data: hasData ? segments.map((s) => s.value) : [1],
        backgroundColor: hasData ? segments.map((s) => s.color) : [darkMode ? '#1E293B' : '#E2E8F0'],
        borderColor: darkMode ? '#0F172A' : '#FFFFFF',
        borderWidth: 2,
        hoverOffset: 6,
      },
    ],
  };

  return (
    <div className="grid sm:grid-cols-12 gap-6 items-center">
      <div className="sm:col-span-6 relative h-56 flex items-center justify-center">
        <Doughnut
          data={chartData}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            cutout: '68%',
            plugins: {
              legend: { display: false },
              tooltip: {
                enabled: hasData,
                callbacks: {
                  label: (ctx) => `${ctx.label}: ${formatINR(Number(ctx.raw))}`,
                },
              },
            },
          }}
        />
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Gross Income</span>
          <span className="font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
            {formatCompactINR(inc.gross_total_income)}
          </span>
        </div>
      </div>

      <div className="sm:col-span-6 space-y-2.5">
        {hasData ? (
          segments.map((seg) => {
            const pct = inc.gross_total_income > 0 ? Math.round((seg.value / inc.gross_total_income) * 100) : 0;
            return (
              <div key={seg.label} className="flex items-center justify-between text-xs gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="text-slate-700 dark:text-slate-300 truncate">{seg.label}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                  <span className="text-slate-900 dark:text-white font-semibold">{formatCompactINR(seg.value)}</span>
                  <span className="text-slate-400 w-9 text-right">{pct}%</span>
                </div>
              </div>
            );
          })
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Enter your salary or other income heads to inspect your income composition.
          </p>
        )}
      </div>
    </div>
  );
}

export function RegimeComparisonChart({
  calculation,
  darkMode,
}: {
  calculation: TaxCalculationResult;
  darkMode: boolean;
}) {
  const tickColor = darkMode ? '#94A3B8' : '#64748B';
  const gridColor = darkMode ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.06)';

  const data = {
    labels: ['Deductions', 'Taxable Income', 'Final Tax Payable'],
    datasets: [
      {
        label: 'Old Tax Regime',
        data: [
          calculation.old_regime.total_deductions,
          calculation.old_regime.taxable_income,
          calculation.old_regime.final_tax_payable,
        ],
        backgroundColor: '#7C3AED',
        borderRadius: 6,
        barPercentage: 0.72,
      },
      {
        label: 'New Tax Regime',
        data: [
          calculation.new_regime.total_deductions,
          calculation.new_regime.taxable_income,
          calculation.new_regime.final_tax_payable,
        ],
        backgroundColor: '#06B6D4',
        borderRadius: 6,
        barPercentage: 0.72,
      },
    ],
  };

  return (
    <div className="h-60">
      <Bar
        data={data}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'top',
              align: 'end',
              labels: {
                color: tickColor,
                boxWidth: 10,
                boxHeight: 10,
                font: { size: 11 },
              },
            },
            tooltip: {
              callbacks: {
                label: (ctx) => `${ctx.dataset.label}: ${formatINR(Number(ctx.raw))}`,
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: tickColor, font: { size: 11 } },
            },
            y: {
              grid: { color: gridColor },
              ticks: {
                color: tickColor,
                font: { size: 11 },
                callback: (value) => formatCompactINR(Number(value)),
              },
            },
          },
        }}
      />
    </div>
  );
}

export function OptimizationComparisonChart({
  optimization,
  darkMode,
}: {
  optimization: OptimizationResult;
  darkMode: boolean;
}) {
  const tickColor = darkMode ? '#94A3B8' : '#64748B';
  const gridColor = darkMode ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.06)';

  const data = {
    labels: ['Old Regime Tax', 'New Regime Tax', 'Lowest Payable Tax'],
    datasets: [
      {
        label: 'Current Plan',
        data: [
          optimization.before_optimization.old_regime_tax,
          optimization.before_optimization.new_regime_tax,
          optimization.before_optimization.lowest_tax,
        ],
        backgroundColor: '#6366F1',
        borderRadius: 6,
      },
      {
        label: 'After Eligible Deductions',
        data: [
          optimization.after_optimization.old_regime_tax,
          optimization.after_optimization.new_regime_tax,
          optimization.after_optimization.lowest_tax,
        ],
        backgroundColor: '#10B981',
        borderRadius: 6,
      },
    ],
  };

  return (
    <div className="h-56">
      <Bar
        data={data}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'top',
              align: 'end',
              labels: { color: tickColor, boxWidth: 10, boxHeight: 10, font: { size: 11 } },
            },
            tooltip: {
              callbacks: {
                label: (ctx) => `${ctx.dataset.label}: ${formatINR(Number(ctx.raw))}`,
              },
            },
          },
          scales: {
            x: { grid: { display: false }, ticks: { color: tickColor, font: { size: 11 } } },
            y: {
              grid: { color: gridColor },
              ticks: {
                color: tickColor,
                font: { size: 11 },
                callback: (v) => formatCompactINR(Number(v)),
              },
            },
          },
        }}
      />
    </div>
  );
}
