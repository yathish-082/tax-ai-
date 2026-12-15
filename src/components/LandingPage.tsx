import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Bot,
  Calculator,
  CheckCircle2,
  ChevronDown,
  FileText,
  Scale,
  ShieldCheck,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import { api } from '../services/api';
import { formatINR, type TaxCalculationResult } from '../types/tax';

interface LandingPageProps {
  onOpenAuth: (mode: 'login' | 'register') => void;
}

const FAQS = [
  {
    q: 'Which tax slabs are used for FY 2025-26 (AY 2026-27)?',
    a: 'Calculations implement the revised Section 115BAC New Regime slabs enacted in Finance Act 2025: 0–₹4L (Nil), ₹4L–₹8L (5%), ₹8L–₹12L (10%), ₹12L–₹16L (15%), ₹16L–₹20L (20%), ₹20L–₹24L (25%), and above ₹24L (30%), alongside the ₹75,000 standard deduction and ₹60,000 Section 87A rebate up to ₹12,00,000 normal taxable income.',
  },
  {
    q: 'How is the Old Tax Regime compared against the New Tax Regime?',
    a: 'Both regimes are calculated independently by the Python Tax Engine using your exact income heads, age bracket, HRA formula u/s 10(13A), and Chapter VI-A limits (80C, 80D, 80CCD(1B), 24(b), 80E, 80G). The regime with lower final tax payable (including surcharge, marginal relief, and 4% cess) is highlighted with the exact rupee difference.',
  },
  {
    q: 'Is my private financial data sent to external AI models?',
    a: 'No personal financial numbers are shared with external AI providers unless you explicitly opt in to AI Context Sharing inside the AI Advisor or Settings. Without consent, the advisor runs strictly on our local rule-based Indian tax engine.',
  },
  {
    q: 'Does the platform replace a Chartered Accountant or official ITR filing?',
    a: 'No. Tax Saving Assistant provides transparent statutory planning estimates and downloadable PDF summaries to help you plan ahead of filing, and does not constitute an official Income Tax assessment.',
  },
];

export function LandingPage({ onOpenAuth }: LandingPageProps) {
  const [previewSalary, setPreviewSalary] = useState(1600000);
  const [preview80C, setPreview80C] = useState(150000);
  const [previewHra, setPreviewHra] = useState(180000);
  const [preview80D, setPreview80D] = useState(25000);
  const [previewResult, setPreviewResult] = useState<TaxCalculationResult | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      api
        .previewTax({
          salary_income: previewSalary,
          sec_80c: preview80C,
          hra_exemption: previewHra,
          sec_80d_self: preview80D,
          financial_year: '2025-26',
        })
        .then((res) => {
          if (active) setPreviewResult(res);
        })
        .catch(() => {});
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [previewSalary, preview80C, previewHra, preview80D]);

  const oldTax = previewResult?.old_regime.final_tax_payable ?? 0;
  const newTax = previewResult?.new_regime.final_tax_payable ?? 0;
  const maxBar = Math.max(oldTax, newTax, 1);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 clean zones */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0"
          >
            Tax Saving Assistant
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#benefits" className="hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0">
              Benefits
            </a>
            <a href="#faq" className="hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="text-sm font-medium text-slate-700 hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="px-4 py-2 text-xs font-semibold text-white rounded-xl bg-gradient-to-r from-indigo-700 to-purple-700 hover:from-indigo-600 hover:to-purple-600 transition-all shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="relative overflow-hidden bg-gradient-to-b from-[#0B1221] via-[#131B3A] to-[#1E1B4B] text-white">
        <div
          className="absolute inset-0 opacity-30 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, rgba(6,182,212,0.28), transparent 45%), radial-gradient(circle at 80% 30%, rgba(139,92,246,0.32), transparent 50%)',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-6 py-16 lg:py-22 grid lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-xs font-medium tracking-wide text-cyan-300">
              FY 2025-26 · AY 2026-27 · Indian Income Tax Act Provisions
            </p>
            <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.1] tracking-tight text-balance">
              Plan Your Indian Taxes With Mathematical Clarity
            </h1>
            <p className="text-base text-slate-300 leading-relaxed max-w-xl">
              Compare India’s Old and New Tax Regimes side-by-side, verify Section 80C, 80D, HRA, and 87A marginal relief rules through a dedicated Python tax engine, and uncover unused deductions without guesswork.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 transition-colors shadow-lg cursor-pointer whitespace-nowrap"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-medium text-white border border-white/20 hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                Sign In to Workspace
              </button>
            </div>
            <div className="pt-4 grid grid-cols-3 gap-6 border-t border-white/10 max-w-lg">
              <div>
                <div className="font-mono text-lg font-semibold text-white tabular-nums">₹12.75L</div>
                <div className="text-xs text-slate-400 mt-0.5">Zero-Tax Salaried Cap (New)</div>
              </div>
              <div>
                <div className="font-mono text-lg font-semibold text-cyan-300 tabular-nums">12+</div>
                <div className="text-xs text-slate-400 mt-0.5">Verified Sections Modeled</div>
              </div>
              <div>
                <div className="font-mono text-lg font-semibold text-white tabular-nums">4%</div>
                <div className="text-xs text-slate-400 mt-0.5">Cess & Marginal Relief</div>
              </div>
            </div>
          </div>

          {/* Live Interactive Dashboard Preview */}
          <div className="lg:col-span-6 flex items-stretch">
            <div className="w-full rounded-2xl bg-slate-900/80 backdrop-blur-xl border border-white/15 p-6 shadow-2xl flex flex-col justify-between space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <h2 className="font-display text-sm font-semibold text-white">
                    Live Regime Preview · FY 2025-26
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Powered by Python Tax Engine · Adjust inputs to test
                  </p>
                </div>
                <span className="text-xs font-mono text-cyan-300 tabular-nums">
                  {previewResult?.recommended_regime === 'old' ? 'Old Regime Better' : 'New Regime Better'}
                </span>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-300">Annual Salary</span>
                    <span className="font-mono text-white tabular-nums">{formatINR(previewSalary)}</span>
                  </div>
                  <input
                    type="range"
                    min={500000}
                    max={4000000}
                    step={50000}
                    value={previewSalary}
                    onChange={(e) => setPreviewSalary(Number(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                    aria-label="Annual Salary Preview"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-300">Section 80C</span>
                    <span className="font-mono text-white tabular-nums">{formatINR(preview80C)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={150000}
                    step={10000}
                    value={preview80C}
                    onChange={(e) => setPreview80C(Number(e.target.value))}
                    className="w-full accent-purple-400 cursor-pointer"
                    aria-label="Section 80C Preview"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-300">HRA Exemption</span>
                    <span className="font-mono text-white tabular-nums">{formatINR(previewHra)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={500000}
                    step={15000}
                    value={previewHra}
                    onChange={(e) => setPreviewHra(Number(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                    aria-label="HRA Exemption Preview"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-300">Section 80D Health</span>
                    <span className="font-mono text-white tabular-nums">{formatINR(preview80D)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={75000}
                    step={5000}
                    value={preview80D}
                    onChange={(e) => setPreview80D(Number(e.target.value))}
                    className="w-full accent-purple-400 cursor-pointer"
                    aria-label="Section 80D Preview"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-300">New Tax Regime (u/s 115BAC)</span>
                    <span className="font-mono font-semibold text-cyan-300 tabular-nums">{formatINR(newTax)}</span>
                  </div>
                  <div className="h-3 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 transition-all duration-300"
                      style={{ width: `${Math.max(4, (newTax / maxBar) * 100)}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-300">Old Tax Regime</span>
                    <span className="font-mono font-semibold text-purple-300 tabular-nums">{formatINR(oldTax)}</span>
                  </div>
                  <div className="h-3 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-purple-500 to-indigo-600 transition-all duration-300"
                      style={{ width: `${Math.max(4, (oldTax / maxBar) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/10 text-xs">
                <span className="text-slate-300">Estimated Regime Savings</span>
                <span className="font-mono text-base font-bold text-emerald-400 tabular-nums">
                  {formatINR(previewResult?.estimated_savings ?? 0)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Bento Grid */}
      <section id="features" className="max-w-7xl mx-auto px-6 py-20">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold text-indigo-700 tracking-wide">Core Capabilities</p>
          <h2 className="font-display text-3xl font-bold text-slate-950 mt-2 text-balance">
            Built for Indian Taxpayers, Salaried Professionals, and Consultants
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 rounded-2xl bg-white border border-slate-200 p-7 flex flex-col justify-between">
            <div>
              <Scale className="w-7 h-7 text-indigo-700 mb-4" />
              <h3 className="font-display text-xl font-bold text-slate-900">
                Old vs New Tax Regime Side-by-Side Comparison
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Evaluate FY 2025-26 Finance Act slabs, ₹75,000 vs ₹50,000 standard deduction, Section 87A rebate up to ₹12,00,000, marginal relief, surcharge brackets, and 4% Health & Education Cess in one unified comparison.
              </p>
            </div>
            <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-3 gap-4 text-xs">
              <div>
                <div className="font-semibold text-slate-900">Slab Accuracy</div>
                <div className="text-slate-500 mt-0.5">Age-aware Old slabs & 115BAC</div>
              </div>
              <div>
                <div className="font-semibold text-slate-900">Marginal Relief</div>
                <div className="text-slate-500 mt-0.5">87A & Surcharge thresholds</div>
              </div>
              <div>
                <div className="font-semibold text-slate-900">Capital Gains</div>
                <div className="text-slate-500 mt-0.5">STCG 111A & LTCG 112A rules</div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-7">
            <Calculator className="w-7 h-7 text-cyan-600 mb-4" />
            <h3 className="font-display text-xl font-bold text-slate-900">
              Interactive Deduction Engine
            </h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Manage Section 80C, 80D, 80E, 80G, 80CCD(1B), Employer NPS 80CCD(2), Section 24(b), and automated HRA u/s 10(13A) with real statutory caps.
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-7">
            <TrendingDown className="w-7 h-7 text-purple-700 mb-4" />
            <h3 className="font-display text-xl font-bold text-slate-900">
              Tax Optimisation Engine
            </h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Detects unused deduction headroom, models before-and-after tax impact, and clearly outlines eligibility without pushing lock-in investments solely for tax saving.
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-7">
            <Bot className="w-7 h-7 text-indigo-700 mb-4" />
            <h3 className="font-display text-xl font-bold text-slate-900">
              Consent-First AI Tax Advisor
            </h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Ask questions in plain English. Separates verified statutory tax rules from AI explanations, with an automatic local rule-based fallback.
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-7">
            <FileText className="w-7 h-7 text-cyan-600 mb-4" />
            <h3 className="font-display text-xl font-bold text-slate-900">
              PDF Tax Reports & History
            </h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Save snapshots across scenarios, compare historical calculations side-by-side, and export formatted PDF tax planning reports.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-white border-y border-slate-200 py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold text-indigo-700 tracking-wide">Workflow</p>
            <h2 className="font-display text-3xl font-bold text-slate-950 mt-2 text-balance">
              Four Structured Steps From Income Entry to Exportable Tax Plan
            </h2>
          </div>

          <div className="grid md:grid-cols-4 gap-8">
            {[
              {
                num: '01. Aggregate Income',
                desc: 'Enter Salary, House Property, Business income, Capital Gains (111A/112A), and Savings/FD interest.',
              },
              {
                num: '02. Validate Deductions',
                desc: 'Configure 80C, 80D, NPS, Home Loan Interest, and HRA with automatic statutory limit checks.',
              },
              {
                num: '03. Compare & Optimise',
                desc: 'Let the Python Tax Engine compare Old vs New Regimes and quantify unused deduction opportunities.',
              },
              {
                num: '04. Consult & Export',
                desc: 'Ask the AI Advisor context-aware questions and download a structured PDF tax summary.',
              },
            ].map((step) => (
              <div key={step.num} className="space-y-2.5">
                <h3 className="font-display text-base font-bold text-slate-950">{step.num}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits & Statutory Precision */}
      <section id="benefits" className="max-w-7xl mx-auto px-6 py-20 grid lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs font-semibold text-indigo-700 tracking-wide">Why Tax Saving Assistant</p>
          <h2 className="font-display text-3xl font-bold text-slate-950 text-balance">
            Deterministic Python Math Paired With Explainable AI Guidance
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Every rupee of slab tax, Section 87A rebate, marginal relief, surcharge, and 4% cess is computed by a dedicated, unit-tested Python calculation engine—never guessed by an LLM.
          </p>
          <ul className="space-y-3 pt-2">
            {[
              'Separated statutory rules for FY 2025-26 (AY 2026-27) and FY 2024-25',
              'Explicit AI data-sharing consent toggle with local rule-based fallback',
              'SQLite persistence with scrypt password hashing and rate-limited APIs',
              'Transparent step-by-step calculation assumptions shown on every screen',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-6 rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-purple-950 text-white p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div>
              <div className="font-display text-base font-bold">FY 2025-26 New Regime Slabs</div>
              <div className="text-xs text-slate-400">Section 115BAC (Default Regime)</div>
            </div>
            <BarChart3 className="w-5 h-5 text-cyan-400" />
          </div>
          <div className="space-y-2.5 text-xs font-mono tabular-nums">
            {[
              ['₹0 – ₹4,00,000', 'Nil (0%)'],
              ['₹4,00,001 – ₹8,00,000', '5%'],
              ['₹8,00,001 – ₹12,00,000', '10%'],
              ['₹12,00,001 – ₹16,00,000', '15%'],
              ['₹16,00,001 – ₹20,00,000', '20%'],
              ['₹20,00,001 – ₹24,00,000', '25%'],
              ['Above ₹24,00,000', '30%'],
            ].map(([slab, rate]) => (
              <div key={slab} className="flex items-center justify-between py-1.5 border-b border-white/5">
                <span className="text-slate-300">{slab}</span>
                <span className="text-cyan-300 font-semibold">{rate}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-300">
            Standard Deduction: ₹75,000 · Resident 87A Rebate up to ₹60,000 for normal taxable income ≤ ₹12,00,000.
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="bg-white border-t border-slate-200 py-20">
        <div className="max-w-3xl mx-auto px-6">
          <div className="mb-10">
            <p className="text-xs font-semibold text-indigo-700 tracking-wide">Questions</p>
            <h2 className="font-display text-3xl font-bold text-slate-950 mt-2">
              Frequently Asked Questions
            </h2>
          </div>
          <div className="divide-y divide-slate-200 border-y border-slate-200">
            {FAQS.map((item, idx) => (
              <div key={item.q} className="py-4">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 text-left font-display text-sm font-semibold text-slate-900 py-1 cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                      openFaq === idx ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openFaq === idx && (
                  <p className="text-sm text-slate-600 leading-relaxed pt-2 pr-6">{item.a}</p>
                )}
              </div>
            ))}
          </div>

          <div className="mt-12 rounded-2xl bg-slate-900 text-white p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <h3 className="font-display text-xl font-bold">Ready to compare your FY 2025-26 tax liability?</h3>
              <p className="text-sm text-slate-300 mt-1">
                Create your private workspace or explore with preloaded sample figures.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 transition-colors shrink-0 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              <span>Get Started</span>
            </button>
          </div>
        </div>
      </section>

      <footer className="bg-slate-950 text-slate-400 py-8 border-t border-slate-900">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2 text-slate-300 font-medium">
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
            <span>Tax Saving Assistant · Indian Income Tax Planning (FY 2025-26 / AY 2026-27)</span>
          </div>
          <span>Estimates are for educational planning and not an official ITR assessment.</span>
        </div>
      </footer>
    </div>
  );
}
