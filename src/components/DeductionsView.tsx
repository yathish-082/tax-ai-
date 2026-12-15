import React, { useEffect, useState } from 'react';
import { Loader2, Save, Calculator } from 'lucide-react';
import { formatINR, type DeductionsDetails, type TaxCalculationResult } from '../types/tax';

interface DeductionsViewProps {
  deductions: DeductionsDetails;
  calculation: TaxCalculationResult;
  financialYear: string;
  age: number;
  onSave: (data: DeductionsDetails) => Promise<void>;
}

export function DeductionsView({
  deductions,
  calculation,
  financialYear,
  age,
  onSave,
}: DeductionsViewProps) {
  const [form, setForm] = useState<DeductionsDetails>(deductions);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(deductions);
  }, [deductions]);

  const isSenior = age >= 60;
  const self80DLimit = isSenior ? 50000 : 25000;
  const parents80DLimit = form.parents_senior_citizen ? 50000 : 25000;

  // Live preview of HRA u/s 10(13A) formula
  const computedHra =
    form.basic_plus_da > 0 && form.hra_received > 0 && form.rent_paid > 0
      ? Math.round(
          Math.min(
            form.hra_received,
            Math.max(0, form.rent_paid - 0.1 * form.basic_plus_da),
            (form.is_metro ? 0.5 : 0.4) * form.basic_plus_da
          )
        )
      : Number(form.hra_exemption || 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({ ...form, hra_exemption: computedHra });
    } finally {
      setSaving(false);
    }
  }

  const oldStd = calculation.old_regime.deduction_breakdown.find((d) => d.section === 'Section 16(ia)')?.allowed ?? 0;
  const newStd = calculation.new_regime.deduction_breakdown.find((d) => d.section === 'Section 16(ia)')?.allowed ?? 0;

  const cards: Array<{
    key: keyof DeductionsDetails;
    section: string;
    title: string;
    eligibility: string;
    limit: number | null;
    limitLabel: string;
    note: string;
  }> = [
    {
      key: 'sec_80c',
      section: 'Section 80C',
      title: 'PPF, ELSS, EPF, LIC & Tuition Fees',
      eligibility: 'Old Regime Only',
      limit: 150000,
      limitLabel: '₹1,50,000 cap (80CCE)',
      note: 'Combined limit across EPF, PPF, ELSS mutual funds, 5-year tax-saving FDs, and home loan principal.',
    },
    {
      key: 'sec_80ccd_1b',
      section: 'Section 80CCD(1B)',
      title: 'Additional NPS Tier-I (Self)',
      eligibility: 'Old Regime Only',
      limit: 50000,
      limitLabel: '₹50,000 extra cap',
      note: 'Dedicated NPS contribution deduction over and above ₹1.5L Section 80C limit.',
    },
    {
      key: 'sec_80ccd_2',
      section: 'Section 80CCD(2)',
      title: 'Employer NPS Contribution',
      eligibility: 'Old & New Regimes',
      limit: Math.round((form.basic_plus_da || calculation.income_summary.salary_income * 0.5) * 0.14),
      limitLabel: '14% Basic+DA (New) · 10% (Old)',
      note: 'Employer payroll NPS contribution is deductible under both New and Old Regimes.',
    },
    {
      key: 'sec_80d_self',
      section: 'Section 80D (Self)',
      title: 'Health Insurance (Self & Family)',
      eligibility: 'Old Regime Only',
      limit: self80DLimit,
      limitLabel: isSenior ? '₹50,000 (Senior)' : '₹25,000 (<60 yrs)',
      note: 'Includes up to ₹5,000 preventive health checkup within the annual limit.',
    },
    {
      key: 'sec_80d_parents',
      section: 'Section 80D (Parents)',
      title: 'Health Insurance (Parents)',
      eligibility: 'Old Regime Only',
      limit: parents80DLimit,
      limitLabel: form.parents_senior_citizen ? '₹50,000 (Parents ≥60)' : '₹25,000 (Parents <60)',
      note: 'Additional deduction for parents’ health policy or senior medical expenses.',
    },
    {
      key: 'sec_24b',
      section: 'Section 24(b)',
      title: 'Home Loan Interest (Self-Occupied)',
      eligibility: 'Old Regime Only',
      limit: 200000,
      limitLabel: '₹2,00,000 cap',
      note: 'Interest payable on housing loan for self-occupied residential property.',
    },
    {
      key: 'sec_80e',
      section: 'Section 80E',
      title: 'Higher Education Loan Interest',
      eligibility: 'Old Regime Only',
      limit: null,
      limitLabel: 'No monetary upper limit',
      note: '100% of interest paid on eligible education loan for up to 8 assessment years.',
    },
    {
      key: 'sec_80g',
      section: 'Section 80G',
      title: 'Charitable Donations',
      eligibility: 'Old Regime Only',
      limit: null,
      limitLabel: '50% or 100% by fund type',
      note: 'Enter gross donation amount; select fund eligibility mode below.',
    },
    {
      key: 'professional_tax',
      section: 'Section 16(iii)',
      title: 'Professional Tax Paid',
      eligibility: 'Old Regime Only',
      limit: 2500,
      limitLabel: '₹2,500 statutory cap',
      note: 'State professional tax deducted by employer from salary.',
    },
    {
      key: 'lta_exemption',
      section: 'Section 10(5)',
      title: 'Leave Travel Allowance (LTA)',
      eligibility: 'Old Regime Only',
      limit: null,
      limitLabel: 'Actual domestic travel fare',
      note: 'Exemption on domestic air/rail travel fares (2 journeys in a 4-year block).',
    },
    {
      key: 'sec_80tta_ttb',
      section: isSenior ? 'Section 80TTB' : 'Section 80TTA',
      title: isSenior ? 'Senior Deposit Interest Deduction' : 'Savings Interest Deduction',
      eligibility: 'Old Regime Only',
      limit: isSenior ? 50000 : 10000,
      limitLabel: isSenior ? '₹50,000 cap' : '₹10,000 cap',
      note: isSenior
        ? 'Covers savings & FD interest for resident senior citizens.'
        : 'Applies to bank/post office savings account interest only.',
    },
    {
      key: 'other_deductions',
      section: 'Other Chapters',
      title: '80DD / 80U / 80GG / Other Eligible',
      eligibility: 'Old Regime Only',
      limit: null,
      limitLabel: 'As per statutory section',
      note: 'Any other verified Chapter VI-A deduction applicable to your return.',
    },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-6 animate-rise">
      {/* Summary Banner */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Deduction Management · FY {financialYear}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Old Regime Total Allowed: <span className="font-mono font-semibold text-slate-900 dark:text-white">{formatINR(calculation.old_regime.total_deductions)}</span> · New Regime Total Allowed: <span className="font-mono font-semibold text-cyan-600 dark:text-cyan-400">{formatINR(calculation.new_regime.total_deductions)}</span>
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-indigo-700 to-purple-700 hover:from-indigo-600 hover:to-purple-600 transition-all disabled:opacity-60 cursor-pointer whitespace-nowrap self-start lg:self-auto"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>Save Deductions & Recalculate</span>
        </button>
      </div>

      {/* Automatic Standard Deduction & Interactive HRA Calculator */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Section 16(ia) · Automatic</span>
              <span>Old & New Regimes</span>
            </div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mt-1">
              Standard Deduction (Salaried)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
              Automatically applied whenever salaried income is entered. No receipts required.
            </p>
          </div>
          <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">New Regime Allowed</span>
              <span className="font-mono font-bold text-cyan-600 dark:text-cyan-400 tabular-nums">
                {formatINR(newStd)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">Old Regime Allowed</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                {formatINR(oldStd)}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Calculator className="w-3.5 h-3.5 text-indigo-600 dark:text-cyan-400" />
                <span>Section 10(13A) · Old Regime Only</span>
              </div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mt-0.5">
                HRA Exemption Calculator
              </h3>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Eligible HRA Exemption</div>
              <div className="font-mono text-lg font-bold text-indigo-700 dark:text-cyan-400 tabular-nums">
                {formatINR(computedHra)}
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Basic + DA (Annual)
              </label>
              <input
                type="number"
                min={0}
                value={form.basic_plus_da || 0}
                onChange={(e) => setForm((p) => ({ ...p, basic_plus_da: Math.max(0, Number(e.target.value) || 0) }))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Actual HRA Received
              </label>
              <input
                type="number"
                min={0}
                value={form.hra_received || 0}
                onChange={(e) => setForm((p) => ({ ...p, hra_received: Math.max(0, Number(e.target.value) || 0) }))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Annual Rent Paid
              </label>
              <input
                type="number"
                min={0}
                value={form.rent_paid || 0}
                onChange={(e) => setForm((p) => ({ ...p, rent_paid: Math.max(0, Number(e.target.value) || 0) }))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                City Tier
              </label>
              <select
                value={form.is_metro ? '1' : '0'}
                onChange={(e) => setForm((p) => ({ ...p, is_metro: e.target.value === '1' }))}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
              >
                <option value="1">Metro (50% Basic)</option>
                <option value="0">Non-Metro (40% Basic)</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Deduction Cards Grid */}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
        {cards.map((card) => {
          const val = Number(form[card.key] || 0);
          const allowed = card.limit !== null ? Math.min(val, card.limit) : val;
          const pct = card.limit && card.limit > 0 ? Math.min(100, Math.round((allowed / card.limit) * 100)) : 0;

          return (
            <div
              key={card.key}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-indigo-700 dark:text-cyan-400">{card.section}</span>
                  <span>{card.eligibility}</span>
                </div>
                <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white mt-1">
                  {card.title}
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{card.note}</p>
              </div>

              <div className="space-y-2.5">
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400">
                    ₹
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={val}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        [card.key]: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-full pl-8 pr-3 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    aria-label={card.title}
                  />
                </div>

                {card.key === 'sec_80d_parents' && (
                  <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(form.parents_senior_citizen)}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, parents_senior_citizen: e.target.checked }))
                      }
                      className="rounded border-slate-300 text-indigo-600"
                    />
                    <span>Parents are Senior Citizens (≥60 yrs)</span>
                  </label>
                )}

                {card.key === 'sec_80g' && (
                  <select
                    value={form.sec_80g_mode}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        sec_80g_mode: e.target.value as DeductionsDetails['sec_80g_mode'],
                      }))
                    }
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  >
                    <option value="50_percent_no_limit">50% Eligible (No Qualifying Limit)</option>
                    <option value="100_percent">100% Eligible (PMNRF / Govt Relief)</option>
                    <option value="50_percent_10_agti">50% Eligible (10% Adjusted GTI Cap)</option>
                  </select>
                )}

                {card.limit !== null && (
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-cyan-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}

                <div className="flex items-center justify-between text-[11px] pt-0.5">
                  <span className="text-slate-500 dark:text-slate-400">{card.limitLabel}</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                    Deductible: {formatINR(allowed)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </form>
  );
}
