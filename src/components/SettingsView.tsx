import React, { useEffect, useState } from 'react';
import { Loader2, LogOut, Save, Database } from 'lucide-react';
import type { User, UserProfile } from '../types/tax';

interface SettingsViewProps {
  user: User;
  profile: UserProfile;
  onSaveProfile: (payload: Partial<UserProfile> & { fullName?: string }) => Promise<void>;
  onLoadSample: () => Promise<void>;
  onLogout: () => Promise<void>;
}

export function SettingsView({
  user,
  profile,
  onSaveProfile,
  onLoadSample,
  onLogout,
}: SettingsViewProps) {
  const [fullName, setFullName] = useState(user.fullName);
  const [form, setForm] = useState<UserProfile>(profile);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFullName(user.fullName);
    setForm(profile);
  }, [user, profile]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile({ ...form, fullName });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 animate-rise max-w-4xl">
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Profile & Tax Preferences
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Age bracket, residential status, financial year rules, and AI privacy preferences.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-indigo-700 to-purple-700 hover:from-indigo-600 hover:to-purple-600 transition-all disabled:opacity-60 cursor-pointer whitespace-nowrap"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>Save Settings</span>
        </button>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
          Personal Taxpayer Profile
        </h3>
        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Account Email
            </label>
            <input
              type="email"
              disabled
              value={user.email}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950/40 text-slate-500 cursor-not-allowed"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Age (Determines Senior / Super Senior Old Slabs)
            </label>
            <input
              type="number"
              min={18}
              max={110}
              value={form.age}
              onChange={(e) => setForm((p) => ({ ...p, age: Math.max(18, Number(e.target.value) || 32) }))}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Residential Status
            </label>
            <select
              value={form.residential_status}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  residential_status: e.target.value as UserProfile['residential_status'],
                }))
              }
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
            >
              <option value="resident">Resident Individual (87A Rebate Eligible)</option>
              <option value="non_resident">Non-Resident Indian (NRI)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              City
            </label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Employment Category
            </label>
            <select
              value={form.employment_type}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  employment_type: e.target.value as UserProfile['employment_type'],
                }))
              }
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
            >
              <option value="salaried">Salaried Employee</option>
              <option value="business">Business Owner / Consultant</option>
              <option value="freelancer">Freelancer / Professional (44ADA)</option>
              <option value="retired">Retired / Pensioner</option>
            </select>
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
          Financial Year & AI Advisor Configuration
        </h3>
        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Active Financial Year
            </label>
            <select
              value={form.financial_year}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  financial_year: e.target.value as UserProfile['financial_year'],
                }))
              }
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
            >
              <option value="2025-26">FY 2025-26 (AY 2026-27) · Finance Act 2025</option>
              <option value="2024-25">FY 2024-25 (AY 2025-26)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              AI Advisor Engine
            </label>
            <select
              value={form.ai_provider}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  ai_provider: e.target.value as UserProfile['ai_provider'],
                }))
              }
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
            >
              <option value="gemini">Gemini AI (with Rule-Based Fallback)</option>
              <option value="rule-based">Rule-Based Engine Only (100% Offline)</option>
            </select>
          </div>
        </div>

        <label className="flex items-start gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(form.ai_consent_granted)}
            onChange={(e) => setForm((p) => ({ ...p, ai_consent_granted: e.target.checked }))}
            className="mt-0.5 rounded border-slate-300 text-indigo-600"
          />
          <div className="text-xs">
            <div className="font-semibold text-slate-900 dark:text-white">
              Allow Sharing Anonymised Financial Summary With Gemini AI Advisor
            </div>
            <p className="text-slate-500 dark:text-slate-400 mt-0.5">
              When unchecked, no personal income or deduction values are sent to any external LLM provider.
            </p>
          </div>
        </label>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onLoadSample}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <Database className="w-4 h-4 text-indigo-600 dark:text-cyan-400" />
          <span>Reset / Load Sample Taxpayer Data</span>
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </form>
  );
}
