import React, { useEffect, useState } from 'react';
import { Loader2, Save, RotateCcw } from 'lucide-react';
import { formatINR, type IncomeDetails } from '../types/tax';

interface IncomeViewProps {
  income: IncomeDetails;
  financialYear: string;
  onSave: (data: IncomeDetails) => Promise<void>;
}

const FIELDS: Array<{
  key: keyof IncomeDetails;
  label: string;
  helper: string;
  group: string;
}> = [
  {
    key: 'salary_income',
    label: 'Gross Annual Salary & Allowances',
    helper: 'Total CTC salary components before standard deduction & HRA exemption',
    group: 'Primary Income Heads',
  },
  {
    key: 'house_property_income',
    label: 'Net Rental / House Property Income',
    helper: 'Net annual value after municipal taxes and 30% statutory maintenance deduction',
    group: 'Primary Income Heads',
  },
  {
    key: 'business_income',
    label: 'Business or Professional Income (Net Profit)',
    helper: 'Taxable business profit or Section 44ADA presumptive professional income',
    group: 'Primary Income Heads',
  },
  {
    key: 'stcg_111a',
    label: 'Short-Term Capital Gains u/s 111A (Equity/MF)',
    helper: 'Taxed at flat 20% special rate (post-July 2024 Finance Act)',
    group: 'Capital Gains',
  },
  {
    key: 'ltcg_112a',
    label: 'Long-Term Capital Gains u/s 112A (Equity/MF)',
    helper: '₹1,25,000 annual exemption applied automatically; excess taxed at 12.5%',
    group: 'Capital Gains',
  },
  {
    key: 'capital_gains_other',
    label: 'Other Long-Term Capital Gains (Property/Gold)',
    helper: 'Taxed at 12.5% special rate without indexation',
    group: 'Capital Gains',
  },
  {
    key: 'savings_interest',
    label: 'Savings Account Interest',
    helper: 'Eligible for Section 80TTA (up to ₹10,000) or 80TTB for seniors under Old Regime',
    group: 'Interest & Other Sources',
  },
  {
    key: 'fd_interest',
    label: 'Fixed Deposit / RD / Bond Interest',
    helper: 'Fully taxable under Income from Other Sources (80TTB eligible for seniors)',
    group: 'Interest & Other Sources',
  },
  {
    key: 'other_income',
    label: 'Dividends & Other Taxable Income',
    helper: 'Dividends, freelance honorarium, or miscellaneous taxable receipts',
    group: 'Interest & Other Sources',
  },
  {
    key: 'exempt_income',
    label: 'Exempt Income / PPF Interest (Informational)',
    helper: 'Tax-exempt income recorded for completeness; excluded from taxable gross total',
    group: 'Interest & Other Sources',
  },
];

export function IncomeView({ income, financialYear, onSave }: IncomeViewProps) {
  const [form, setForm] = useState<IncomeDetails>(income);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(income);
  }, [income]);

  const grossTotal =
    Number(form.salary_income || 0) +
    Number(form.house_property_income || 0) +
    Number(form.business_income || 0) +
    Number(form.stcg_111a || 0) +
    Number(form.ltcg_112a || 0) +
    Number(form.capital_gains_other || 0) +
    Number(form.savings_interest || 0) +
    Number(form.fd_interest || 0) +
    Number(form.other_income || 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(form);
    } finally {
      setSaving(false);
    }
  }

  const groups = ['Primary Income Heads', 'Capital Gains', 'Interest & Other Sources'];

  return (
    <form onSubmit={handleSubmit} className="space-y-6 animate-rise">
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Income Details · FY {financialYear}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Enter annual figures across all Indian Income Tax heads. Saving recalculates both regimes automatically.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Aggregated Gross Income</div>
            <div className="font-mono text-xl font-bold text-indigo-700 dark:text-cyan-400 tabular-nums">
              {formatINR(grossTotal)}
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-indigo-700 to-purple-700 hover:from-indigo-600 hover:to-purple-600 transition-all disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Save & Recalculate</span>
          </button>
        </div>
      </div>

      {groups.map((group) => (
        <div
          key={group}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">{group}</h3>
            {group === 'Primary Income Heads' && (
              <button
                type="button"
                onClick={() => setForm(income)}
                className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Changes</span>
              </button>
            )}
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FIELDS.filter((f) => f.group === group).map((field) => (
              <div key={field.key} className="space-y-1.5">
                <label
                  htmlFor={`income-${field.key}`}
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  {field.label}
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400">
                    ₹
                  </span>
                  <input
                    id={`income-${field.key}`}
                    type="number"
                    min={0}
                    step={500}
                    value={form[field.key] || 0}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        [field.key]: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-full pl-8 pr-3.5 py-2.5 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">{field.helper}</p>
              </div>
            ))}
          </div>
        </div>
      ))}
    </form>
  );
}
