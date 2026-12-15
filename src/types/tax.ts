export interface User {
  id: number;
  email: string;
  fullName: string;
  createdAt?: string;
}

export interface UserProfile {
  user_id: number;
  age: number;
  pan_masked: string;
  city: string;
  is_metro: number | boolean;
  residential_status: 'resident' | 'non_resident';
  employment_type: 'salaried' | 'business' | 'freelancer' | 'retired';
  financial_year: '2025-26' | '2024-25';
  preferred_regime: 'auto' | 'old' | 'new';
  ai_consent_granted: number | boolean;
  ai_provider: 'gemini' | 'rule-based';
  updated_at?: string;
}

export interface IncomeDetails {
  salary_income: number;
  house_property_income: number;
  business_income: number;
  stcg_111a: number;
  ltcg_112a: number;
  capital_gains_other: number;
  savings_interest: number;
  fd_interest: number;
  other_income: number;
  exempt_income: number;
}

export interface DeductionsDetails {
  basic_plus_da: number;
  hra_received: number;
  rent_paid: number;
  is_metro: number | boolean;
  hra_exemption: number;
  professional_tax: number;
  lta_exemption: number;
  sec_80c: number;
  sec_80ccd_1b: number;
  sec_80ccd_2: number;
  sec_80d_self: number;
  sec_80d_parents: number;
  parents_senior_citizen: number | boolean;
  sec_80e: number;
  sec_80g: number;
  sec_80g_mode: '50_percent_no_limit' | '100_percent' | '50_percent_10_agti';
  sec_24b: number;
  sec_80tta_ttb: number;
  other_deductions: number;
}

export interface DeductionItemBreakdown {
  section: string;
  title: string;
  entered: number;
  limit: number | null;
  allowed: number;
  eligible: boolean;
  note: string;
}

export interface SlabBreakdownItem {
  slab: string;
  rate_percent: number;
  taxable_amount: number;
  tax: number;
}

export interface RegimeResult {
  regime: 'old' | 'new';
  regime_name: string;
  financial_year: string;
  assessment_year: string;
  age_category: string;
  gross_total_income: number;
  gross_normal_income: number;
  total_deductions: number;
  deduction_breakdown: DeductionItemBreakdown[];
  normal_taxable_income: number;
  capital_gains_taxable: number;
  taxable_income: number;
  slab_tax: number;
  slab_breakdown: SlabBreakdownItem[];
  capital_gains_tax: {
    stcg_111a_tax: number;
    ltcg_112a_taxable: number;
    ltcg_112a_tax: number;
    ltcg_other_tax: number;
    total_special_cg_tax: number;
  };
  rebate_87a: number;
  marginal_relief_87a: number;
  tax_after_rebate: number;
  surcharge_rate_percent: number;
  gross_surcharge: number;
  surcharge_marginal_relief: number;
  surcharge: number;
  cess_rate_percent: number;
  cess: number;
  final_tax_payable: number;
  effective_tax_rate: number;
  marginal_slab_rate: number;
  monthly_tax_equivalent: number;
}

export interface TaxCalculationResult {
  financial_year: string;
  assessment_year: string;
  fy_label: string;
  income_summary: {
    salary_income: number;
    house_property_income: number;
    business_income: number;
    capital_gains: {
      stcg_111a: number;
      ltcg_112a: number;
      capital_gains_other: number;
      total: number;
    };
    interest_income: {
      savings_interest: number;
      fd_interest: number;
      total: number;
    };
    other_income: number;
    exempt_income_note: number;
    gross_normal_income: number;
    gross_total_income: number;
  };
  old_regime: RegimeResult;
  new_regime: RegimeResult;
  recommended_regime: 'old' | 'new';
  estimated_savings: number;
  recommendation_reason: string;
  assumptions: string[];
}

export interface OptimizationOpportunity {
  section: string;
  title: string;
  current_amount: number;
  statutory_limit: number;
  unused_headroom: number;
  applicable_regimes: Array<'old' | 'new'>;
  estimated_old_regime_tax_saved: number;
  estimated_overall_best_tax_saved: number;
  eligibility: string;
  suitability_note: string;
}

export interface OptimizationResult {
  financial_year: string;
  before_optimization: {
    recommended_regime: 'old' | 'new';
    old_regime_tax: number;
    new_regime_tax: number;
    lowest_tax: number;
  };
  after_optimization: {
    recommended_regime: 'old' | 'new';
    old_regime_tax: number;
    new_regime_tax: number;
    lowest_tax: number;
  };
  total_potential_additional_savings: number;
  opportunities: OptimizationOpportunity[];
  disclaimer: string;
}

export interface TaxCalculationSnapshot {
  id: number;
  financial_year: string;
  label: string;
  gross_income: number;
  old_taxable_income: number;
  new_taxable_income: number;
  old_tax: number;
  new_tax: number;
  recommended_regime: 'old' | 'new';
  estimated_savings: number;
  result: {
    calculation: TaxCalculationResult;
    optimization: OptimizationResult;
  };
  created_at: string;
}

export interface TaxReportRecord {
  id: number;
  calculation_id: number | null;
  financial_year: string;
  title: string;
  summary: {
    taxpayerName: string;
    financialYear: string;
    fyLabel: string;
    calculation: TaxCalculationResult;
    optimization: OptimizationResult;
    income: IncomeDetails;
    deductions: DeductionsDetails;
  };
  created_at: string;
}

export interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  source_type: 'user' | 'gemini_contextual' | 'gemini_general' | 'rule_based';
  verified_rules: string[];
  created_at: string;
}

export function formatINR(amount: number | undefined | null): string {
  const n = Math.round(Number(amount || 0));
  return `₹${n.toLocaleString('en-IN')}`;
}

export function formatCompactINR(amount: number | undefined | null): string {
  const n = Number(amount || 0);
  if (n >= 10_000_000) return `₹${(n / 10_000_000).toFixed(2)} Cr`;
  if (n >= 100_000) return `₹${(n / 100_000).toFixed(2)} L`;
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}
