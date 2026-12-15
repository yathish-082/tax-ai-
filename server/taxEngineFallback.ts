/**
 * Deterministic TypeScript mirror of python_tax_engine for serverless environments
 * (e.g., Vercel Node.js functions) where spawning a local Python daemon is unavailable
 * and no external PYTHON_TAX_ENGINE_URL is configured.
 */

const TAX_RULES_BY_FY: Record<string, any> = {
  '2025-26': {
    financial_year: '2025-26',
    assessment_year: '2026-27',
    label: 'FY 2025-26 (AY 2026-27)',
    new_regime: {
      name: 'New Tax Regime (Section 115BAC)',
      is_default: true,
      standard_deduction_salary: 75000,
      slabs: [
        { upto: 400000, rate: 0.0, label: 'Up to ₹4,00,000' },
        { upto: 800000, rate: 0.05, label: '₹4,00,001 – ₹8,00,000' },
        { upto: 1200000, rate: 0.1, label: '₹8,00,001 – ₹12,00,000' },
        { upto: 1600000, rate: 0.15, label: '₹12,00,001 – ₹16,00,000' },
        { upto: 2000000, rate: 0.2, label: '₹16,00,001 – ₹20,00,000' },
        { upto: 2400000, rate: 0.25, label: '₹20,00,001 – ₹24,00,000' },
        { upto: null, rate: 0.3, label: 'Above ₹24,00,000' },
      ],
      rebate_87a: {
        income_limit: 1200000,
        max_rebate: 60000,
        marginal_relief_applicable: true,
        excludes_special_rate_cg: true,
      },
      max_surcharge_rate: 0.25,
      employer_nps_80ccd2_rate: 0.14,
      cess_rate: 0.04,
    },
    old_regime: {
      name: 'Old Tax Regime',
      is_default: false,
      standard_deduction_salary: 50000,
      professional_tax_max: 2500,
      slabs_by_age: {
        below_60: [
          { upto: 250000, rate: 0.0, label: 'Up to ₹2,50,000' },
          { upto: 500000, rate: 0.05, label: '₹2,50,001 – ₹5,00,000' },
          { upto: 1000000, rate: 0.2, label: '₹5,00,001 – ₹10,00,000' },
          { upto: null, rate: 0.3, label: 'Above ₹10,00,000' },
        ],
        senior_60_to_80: [
          { upto: 300000, rate: 0.0, label: 'Up to ₹3,00,000' },
          { upto: 500000, rate: 0.05, label: '₹3,00,001 – ₹5,00,000' },
          { upto: 1000000, rate: 0.2, label: '₹5,00,001 – ₹10,00,000' },
          { upto: null, rate: 0.3, label: 'Above ₹10,00,000' },
        ],
        super_senior_80_plus: [
          { upto: 500000, rate: 0.0, label: 'Up to ₹5,00,000' },
          { upto: 1000000, rate: 0.2, label: '₹5,00,001 – ₹10,00,000' },
          { upto: null, rate: 0.3, label: 'Above ₹10,00,000' },
        ],
      },
      rebate_87a: {
        income_limit: 500000,
        max_rebate: 12500,
        marginal_relief_applicable: false,
        excludes_special_rate_cg: false,
      },
      max_surcharge_rate: 0.37,
      employer_nps_80ccd2_rate: 0.1,
      deduction_limits: {
        sec_80c: 150000,
        sec_80ccd_1b: 50000,
        sec_80d_self_below_60: 25000,
        sec_80d_self_senior: 50000,
        sec_80d_parents_below_60: 25000,
        sec_80d_parents_senior: 50000,
        sec_24b_self_occupied: 200000,
        sec_80tta: 10000,
        sec_80ttb: 50000,
      },
      cess_rate: 0.04,
    },
    capital_gains: {
      stcg_111a_rate: 0.2,
      ltcg_112a_rate: 0.125,
      ltcg_112a_exemption: 125000,
      ltcg_other_rate: 0.125,
    },
    surcharge_brackets: [
      { threshold: 5000000, rate: 0.1 },
      { threshold: 10000000, rate: 0.15 },
      { threshold: 20000000, rate: 0.25 },
      { threshold: 50000000, rate: 0.37 },
    ],
  },
  '2024-25': {
    financial_year: '2024-25',
    assessment_year: '2025-26',
    label: 'FY 2024-25 (AY 2025-26)',
    new_regime: {
      name: 'New Tax Regime (Section 115BAC)',
      is_default: true,
      standard_deduction_salary: 75000,
      slabs: [
        { upto: 300000, rate: 0.0, label: 'Up to ₹3,00,000' },
        { upto: 700000, rate: 0.05, label: '₹3,00,001 – ₹7,00,000' },
        { upto: 1000000, rate: 0.1, label: '₹7,00,001 – ₹10,00,000' },
        { upto: 1200000, rate: 0.15, label: '₹10,00,001 – ₹12,00,000' },
        { upto: 1500000, rate: 0.2, label: '₹12,00,001 – ₹15,00,000' },
        { upto: null, rate: 0.3, label: 'Above ₹15,00,000' },
      ],
      rebate_87a: {
        income_limit: 700000,
        max_rebate: 25000,
        marginal_relief_applicable: true,
        excludes_special_rate_cg: true,
      },
      max_surcharge_rate: 0.25,
      employer_nps_80ccd2_rate: 0.14,
      cess_rate: 0.04,
    },
    old_regime: {
      name: 'Old Tax Regime',
      is_default: false,
      standard_deduction_salary: 50000,
      professional_tax_max: 2500,
      slabs_by_age: {
        below_60: [
          { upto: 250000, rate: 0.0, label: 'Up to ₹2,50,000' },
          { upto: 500000, rate: 0.05, label: '₹2,50,001 – ₹5,00,000' },
          { upto: 1000000, rate: 0.2, label: '₹5,00,001 – ₹10,00,000' },
          { upto: null, rate: 0.3, label: 'Above ₹10,00,000' },
        ],
        senior_60_to_80: [
          { upto: 300000, rate: 0.0, label: 'Up to ₹3,00,000' },
          { upto: 500000, rate: 0.05, label: '₹3,00,001 – ₹5,00,000' },
          { upto: 1000000, rate: 0.2, label: '₹5,00,001 – ₹10,00,000' },
          { upto: null, rate: 0.3, label: 'Above ₹10,00,000' },
        ],
        super_senior_80_plus: [
          { upto: 500000, rate: 0.0, label: 'Up to ₹5,00,000' },
          { upto: 1000000, rate: 0.2, label: '₹5,00,001 – ₹10,00,000' },
          { upto: null, rate: 0.3, label: 'Above ₹10,00,000' },
        ],
      },
      rebate_87a: {
        income_limit: 500000,
        max_rebate: 12500,
        marginal_relief_applicable: false,
        excludes_special_rate_cg: false,
      },
      max_surcharge_rate: 0.37,
      employer_nps_80ccd2_rate: 0.1,
      deduction_limits: {
        sec_80c: 150000,
        sec_80ccd_1b: 50000,
        sec_80d_self_below_60: 25000,
        sec_80d_self_senior: 50000,
        sec_80d_parents_below_60: 25000,
        sec_80d_parents_senior: 50000,
        sec_24b_self_occupied: 200000,
        sec_80tta: 10000,
        sec_80ttb: 50000,
      },
      cess_rate: 0.04,
    },
    capital_gains: {
      stcg_111a_rate: 0.2,
      ltcg_112a_rate: 0.125,
      ltcg_112a_exemption: 125000,
      ltcg_other_rate: 0.125,
    },
    surcharge_brackets: [
      { threshold: 5000000, rate: 0.1 },
      { threshold: 10000000, rate: 0.15 },
      { threshold: 20000000, rate: 0.25 },
      { threshold: 50000000, rate: 0.37 },
    ],
  },
};

export function getRulesFallback(fy = '2025-26') {
  return TAX_RULES_BY_FY[fy] || TAX_RULES_BY_FY['2025-26'];
}

function num(v: any): number {
  const n = Number(v || 0);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function formatINR(v: number): string {
  return `₹${Math.round(v).toLocaleString('en-IN')}`;
}

function getAgeCat(age: number) {
  if (age >= 80) return 'super_senior_80_plus';
  if (age >= 60) return 'senior_60_to_80';
  return 'below_60';
}

function calculateHra(deductions: Record<string, any>) {
  const basic = num(deductions.basic_plus_da);
  const hra = num(deductions.hra_received);
  const rent = num(deductions.rent_paid);
  const isMetro = Boolean(deductions.is_metro ?? true);
  const direct = num(deductions.hra_exemption);

  if (basic > 0 && hra > 0 && rent > 0) {
    const cond1 = hra;
    const cond2 = Math.max(0, rent - 0.1 * basic);
    const cond3 = (isMetro ? 0.5 : 0.4) * basic;
    return Math.round(Math.min(cond1, cond2, cond3));
  }
  return Math.round(direct);
}

function aggregateIncome(income: Record<string, any>) {
  const salary = num(income.salary_income);
  const house = num(income.house_property_income);
  const business = num(income.business_income);
  const stcg = num(income.stcg_111a);
  const ltcg112a = num(income.ltcg_112a);
  const ltcgOther = num(income.capital_gains_other);
  const cgTotal = stcg + ltcg112a + ltcgOther;

  const savingsInt = num(income.savings_interest);
  let fdInt = num(income.fd_interest);
  const legacyInt = num(income.interest_income);
  if (savingsInt === 0 && fdInt === 0 && legacyInt > 0) fdInt = legacyInt;
  const totalInt = savingsInt + fdInt;

  const other = num(income.other_income);
  const exempt = num(income.exempt_income);
  const grossNormal = salary + house + business + totalInt + other;
  const grossTotal = grossNormal + cgTotal;

  return {
    salary_income: Math.round(salary),
    house_property_income: Math.round(house),
    business_income: Math.round(business),
    capital_gains: {
      stcg_111a: Math.round(stcg),
      ltcg_112a: Math.round(ltcg112a),
      capital_gains_other: Math.round(ltcgOther),
      total: Math.round(cgTotal),
    },
    interest_income: {
      savings_interest: Math.round(savingsInt),
      fd_interest: Math.round(fdInt),
      total: Math.round(totalInt),
    },
    other_income: Math.round(other),
    exempt_income_note: Math.round(exempt),
    gross_normal_income: Math.round(grossNormal),
    gross_total_income: Math.round(grossTotal),
  };
}

function validateDeductions(
  deductions: Record<string, any>,
  incomeSummary: ReturnType<typeof aggregateIncome>,
  profile: Record<string, any>,
  fy: string,
  regime: 'old' | 'new'
) {
  const rules = getRulesFallback(fy);
  const salary = incomeSummary.salary_income;
  const grossNormal = incomeSummary.gross_normal_income;
  const age = Number(profile.age || 32);
  const isSenior = age >= 60;
  const parentsSenior = Boolean(deductions.parents_senior_citizen);
  const basicPlusDa = num(deductions.basic_plus_da) || salary * 0.5;
  const items: any[] = [];

  if (regime === 'new') {
    const nr = rules.new_regime;
    const stdDed = salary > 0 ? Math.min(salary, nr.standard_deduction_salary) : 0;
    items.push({
      section: 'Section 16(ia)',
      title: 'Standard Deduction (Salaried)',
      entered: Math.round(stdDed),
      limit: nr.standard_deduction_salary,
      allowed: Math.round(stdDed),
      eligible: salary > 0,
      note: '₹75,000 flat deduction on salary income under New Regime.',
    });

    const empNpsLimit = salary > 0 ? Math.round(basicPlusDa * nr.employer_nps_80ccd2_rate) : 0;
    const empNpsAllowed = salary > 0 ? Math.min(num(deductions.sec_80ccd_2), empNpsLimit) : 0;
    items.push({
      section: 'Section 80CCD(2)',
      title: 'Employer Contribution to NPS',
      entered: Math.round(num(deductions.sec_80ccd_2)),
      limit: empNpsLimit,
      allowed: Math.round(empNpsAllowed),
      eligible: salary > 0,
      note: 'Up to 14% of Basic + DA allowed under New Regime.',
    });

    for (const [section, title, entered, note] of [
      ['Section 10(13A)', 'HRA Exemption', num(deductions.hra_exemption), 'Not available under New Regime.'],
      ['Section 80C', 'PPF / ELSS / EPF / LIC', num(deductions.sec_80c), 'Not available under New Regime.'],
      ['Section 80CCD(1B)', 'NPS Self Contribution', num(deductions.sec_80ccd_1b), 'Not available under New Regime.'],
      [
        'Section 80D',
        'Health Insurance Premium',
        num(deductions.sec_80d_self) + num(deductions.sec_80d_parents),
        'Not available under New Regime.',
      ],
      ['Section 24(b)', 'Home Loan Interest (Self-Occupied)', num(deductions.sec_24b), 'Not available under New Regime.'],
      ['Section 80E', 'Education Loan Interest', num(deductions.sec_80e), 'Not available under New Regime.'],
      ['Section 80G', 'Eligible Donations', num(deductions.sec_80g), 'Not available under New Regime.'],
    ] as Array<[string, string, number, string]>) {
      items.push({ section, title, entered: Math.round(entered), limit: 0, allowed: 0, eligible: false, note });
    }

    return {
      total_deductions: Math.round(stdDed + empNpsAllowed),
      items,
    };
  }

  const oldR = rules.old_regime;
  const lim = oldR.deduction_limits;
  const stdDed = salary > 0 ? Math.min(salary, oldR.standard_deduction_salary) : 0;
  const hraEligible = calculateHra(deductions);
  const hraAllowed = salary > 0 ? Math.min(hraEligible, Math.max(0, salary - stdDed)) : 0;
  const profTax = salary > 0 ? Math.min(num(deductions.professional_tax), oldR.professional_tax_max) : 0;
  const lta = salary > 0 ? Math.min(num(deductions.lta_exemption), Math.max(0, salary - stdDed - hraAllowed)) : 0;
  const sec24b = Math.min(num(deductions.sec_24b), lim.sec_24b_self_occupied);
  const sec80c = Math.min(num(deductions.sec_80c), lim.sec_80c);
  const sec80ccd1b = Math.min(num(deductions.sec_80ccd_1b), lim.sec_80ccd_1b);
  const empNpsLim = salary > 0 ? Math.round(basicPlusDa * oldR.employer_nps_80ccd2_rate) : 0;
  const empNps = salary > 0 ? Math.min(num(deductions.sec_80ccd_2), empNpsLim) : 0;
  const selfCap = isSenior ? lim.sec_80d_self_senior : lim.sec_80d_self_below_60;
  const parCap = parentsSenior ? lim.sec_80d_parents_senior : lim.sec_80d_parents_below_60;
  const sec80dSelf = Math.min(num(deductions.sec_80d_self), selfCap);
  const sec80dPar = Math.min(num(deductions.sec_80d_parents), parCap);
  const sec80e = num(deductions.sec_80e);

  const sec80gMode = String(deductions.sec_80g_mode || '50_percent_no_limit');
  const sec80gRaw = num(deductions.sec_80g);
  let sec80g = sec80gRaw * 0.5;
  if (sec80gMode === '100_percent') sec80g = sec80gRaw;
  else if (sec80gMode === '50_percent_10_agti') {
    const agti = Math.max(0, grossNormal - stdDed - hraAllowed - profTax - lta - sec24b);
    sec80g = Math.min(sec80gRaw * 0.5, agti * 0.1);
  }

  const savInt = incomeSummary.interest_income.savings_interest;
  const totInt = incomeSummary.interest_income.total;
  const ttaEntered = num(deductions.sec_80tta_ttb);
  const ttaLim = isSenior ? lim.sec_80ttb : lim.sec_80tta;
  const ttaAllowed =
    ttaEntered > 0
      ? Math.min(ttaEntered, ttaLim)
      : Math.min(isSenior ? totInt : savInt, ttaLim);

  const otherDed = num(deductions.other_deductions);
  const salaryExemptions = stdDed + hraAllowed + profTax + lta;
  const remainingNormal = Math.max(0, grossNormal - salaryExemptions - sec24b);
  const rawVia = sec80c + sec80ccd1b + empNps + sec80dSelf + sec80dPar + sec80e + sec80g + ttaAllowed + otherDed;
  const effVia = Math.min(rawVia, remainingNormal);
  const totalDed = Math.min(grossNormal, salaryExemptions + sec24b + effVia);

  items.push(
    { section: 'Section 16(ia)', title: 'Standard Deduction', entered: Math.round(stdDed), limit: oldR.standard_deduction_salary, allowed: Math.round(stdDed), eligible: salary > 0, note: '₹50,000 flat deduction in Old Regime.' },
    { section: 'Section 10(13A)', title: 'HRA Exemption', entered: hraEligible, limit: null, allowed: Math.round(hraAllowed), eligible: salary > 0, note: 'Computed u/s 10(13A).' },
    { section: 'Section 16(iii)', title: 'Professional Tax', entered: Math.round(num(deductions.professional_tax)), limit: oldR.professional_tax_max, allowed: Math.round(profTax), eligible: salary > 0, note: 'Up to ₹2,500.' },
    { section: 'Section 10(5)', title: 'LTA Exemption', entered: Math.round(num(deductions.lta_exemption)), limit: null, allowed: Math.round(lta), eligible: salary > 0, note: 'Domestic travel allowance.' },
    { section: 'Section 24(b)', title: 'Home Loan Interest', entered: Math.round(num(deductions.sec_24b)), limit: lim.sec_24b_self_occupied, allowed: Math.round(sec24b), eligible: true, note: 'Up to ₹2,00,000 for self-occupied property.' },
    { section: 'Section 80C', title: '80C Investments', entered: Math.round(num(deductions.sec_80c)), limit: lim.sec_80c, allowed: Math.round(sec80c), eligible: true, note: 'Combined cap ₹1,50,000 u/s 80CCE.' },
    { section: 'Section 80CCD(1B)', title: 'Additional NPS Contribution', entered: Math.round(num(deductions.sec_80ccd_1b)), limit: lim.sec_80ccd_1b, allowed: Math.round(sec80ccd1b), eligible: true, note: 'Extra ₹50,000 NPS deduction.' },
    { section: 'Section 80CCD(2)', title: 'Employer NPS Contribution', entered: Math.round(num(deductions.sec_80ccd_2)), limit: empNpsLim, allowed: Math.round(empNps), eligible: salary > 0, note: 'Up to 10% Basic + DA in Old Regime.' },
    { section: 'Section 80D', title: 'Health Insurance (Self + Parents)', entered: Math.round(num(deductions.sec_80d_self) + num(deductions.sec_80d_parents)), limit: selfCap + parCap, allowed: Math.round(sec80dSelf + sec80dPar), eligible: true, note: 'Self + Parents health insurance.' },
    { section: 'Section 80E', title: 'Education Loan Interest', entered: Math.round(sec80e), limit: null, allowed: Math.round(sec80e), eligible: true, note: '100% of interest paid.' },
    { section: 'Section 80G', title: 'Charitable Donations', entered: Math.round(sec80gRaw), limit: null, allowed: Math.round(sec80g), eligible: true, note: 'Eligible donations.' },
    { section: isSenior ? 'Section 80TTB' : 'Section 80TTA', title: isSenior ? 'Senior Deposit Interest' : 'Savings Interest', entered: Math.round(ttaEntered || (isSenior ? totInt : savInt)), limit: ttaLim, allowed: Math.round(ttaAllowed), eligible: true, note: 'Interest deduction.' },
    { section: 'Other Deductions', title: '80DD / 80U / 80GG / Other', entered: Math.round(otherDed), limit: null, allowed: Math.round(otherDed), eligible: true, note: 'Other eligible Chapter VI-A.' }
  );

  return { total_deductions: Math.round(totalDed), items };
}

function calculateSlabTax(normalTaxable: number, slabs: Array<{ upto: number | null; rate: number; label: string }>) {
  let prev = 0;
  let total = 0;
  const breakdown: any[] = [];
  for (const s of slabs) {
    const upper = s.upto;
    let inSlab = 0;
    if (normalTaxable <= prev) inSlab = 0;
    else if (upper === null) inSlab = normalTaxable - prev;
    else inSlab = Math.min(normalTaxable, upper) - prev;
    const tax = inSlab * s.rate;
    total += tax;
    breakdown.push({
      slab: s.label,
      rate_percent: Math.round(s.rate * 10000) / 100,
      taxable_amount: Math.round(inSlab),
      tax: Math.round(tax),
    });
    if (upper !== null) prev = upper;
  }
  return { total, breakdown };
}

function calculateSingleRegime(
  incomeSummary: ReturnType<typeof aggregateIncome>,
  deductions: Record<string, any>,
  profile: Record<string, any>,
  fy: string,
  regime: 'old' | 'new'
) {
  const rules = getRulesFallback(fy);
  const regimeRules = regime === 'new' ? rules.new_regime : rules.old_regime;
  const age = Number(profile.age || 32);
  const isResident = String(profile.residential_status || 'resident').toLowerCase() === 'resident';
  const ageCat = getAgeCat(age);
  const slabs = regime === 'new' ? regimeRules.slabs : regimeRules.slabs_by_age[ageCat];

  const ded = validateDeductions(deductions, incomeSummary, profile, fy, regime);
  const normalTaxable = Math.max(0, incomeSummary.gross_normal_income - ded.total_deductions);

  const cg = incomeSummary.capital_gains;
  const stcgTax = cg.stcg_111a * rules.capital_gains.stcg_111a_rate;
  const ltcg112aTaxable = Math.max(0, cg.ltcg_112a - rules.capital_gains.ltcg_112a_exemption);
  const ltcg112aTax = ltcg112aTaxable * rules.capital_gains.ltcg_112a_rate;
  const ltcgOtherTax = cg.capital_gains_other * rules.capital_gains.ltcg_other_rate;
  const specialCgTax = stcgTax + ltcg112aTax + ltcgOtherTax;

  const totalTaxable = normalTaxable + cg.total;
  const { total: normalSlabTax, breakdown } = calculateSlabTax(normalTaxable, slabs);

  // Rebate 87A
  let rebate87a = 0;
  let marginalRelief87a = 0;
  let normalAfterRebate = normalSlabTax;
  const rCfg = regimeRules.rebate_87a;
  if (isResident && normalSlabTax > 0) {
    const checkInc = rCfg.excludes_special_rate_cg ? normalTaxable : totalTaxable;
    if (checkInc <= rCfg.income_limit) {
      rebate87a = Math.round(Math.min(normalSlabTax, rCfg.max_rebate));
      normalAfterRebate = Math.max(0, normalSlabTax - rebate87a);
    } else if (rCfg.marginal_relief_applicable) {
      const excess = checkInc - rCfg.income_limit;
      if (normalSlabTax > excess) {
        marginalRelief87a = Math.round(normalSlabTax - excess);
        normalAfterRebate = excess;
      }
    }
  }

  const taxBeforeSurcharge = normalAfterRebate + specialCgTax;
  let surchargeRate = 0;
  let grossSurcharge = 0;
  let surchargeRelief = 0;
  let netSurcharge = 0;

  if (taxBeforeSurcharge > 0 && totalTaxable > 5000000) {
    for (const b of rules.surcharge_brackets) {
      if (totalTaxable > b.threshold) surchargeRate = Math.min(b.rate, regimeRules.max_surcharge_rate);
    }
    const cgRate = Math.min(surchargeRate, 0.15);
    grossSurcharge = normalAfterRebate * surchargeRate + specialCgTax * cgRate;

    let crossedThreshold = 0;
    let prevRate = 0;
    for (const b of rules.surcharge_brackets) {
      if (totalTaxable > b.threshold) crossedThreshold = b.threshold;
    }
    for (const b of rules.surcharge_brackets) {
      if (b.threshold < crossedThreshold) prevRate = Math.min(b.rate, regimeRules.max_surcharge_rate);
    }
    if (crossedThreshold > 0) {
      const excessOver = totalTaxable - crossedThreshold;
      const ratio = totalTaxable > 0 ? normalTaxable / totalTaxable : 1;
      const thNormalTax = calculateSlabTax(crossedThreshold * ratio, slabs).total;
      const thCgTax = totalTaxable > 0 ? specialCgTax * (crossedThreshold / totalTaxable) : 0;
      const taxAtTh = thNormalTax * (1 + prevRate) + thCgTax * (1 + Math.min(prevRate, 0.15));
      const maxTaxPlusSur = taxAtTh + excessOver;
      const actual = taxBeforeSurcharge + grossSurcharge;
      if (actual > maxTaxPlusSur) {
        surchargeRelief = actual - maxTaxPlusSur;
        netSurcharge = Math.max(0, grossSurcharge - surchargeRelief);
      } else {
        netSurcharge = grossSurcharge;
      }
    }
  }

  const taxPlusSur = taxBeforeSurcharge + netSurcharge;
  const cess = taxPlusSur * regimeRules.cess_rate;
  const finalTax = Math.round(taxPlusSur + cess);
  const grossTotal = incomeSummary.gross_total_income;
  let marginalRate = 0;
  for (const s of slabs) {
    if (s.upto === null || normalTaxable <= s.upto) {
      marginalRate = s.rate * 100;
      break;
    }
  }

  return {
    regime,
    regime_name: regimeRules.name,
    financial_year: fy,
    assessment_year: rules.assessment_year,
    age_category: ageCat,
    gross_total_income: grossTotal,
    gross_normal_income: incomeSummary.gross_normal_income,
    total_deductions: ded.total_deductions,
    deduction_breakdown: ded.items,
    normal_taxable_income: Math.round(normalTaxable),
    capital_gains_taxable: cg.total,
    taxable_income: Math.round(totalTaxable),
    slab_tax: Math.round(normalSlabTax),
    slab_breakdown: breakdown,
    capital_gains_tax: {
      stcg_111a_tax: Math.round(stcgTax),
      ltcg_112a_taxable: Math.round(ltcg112aTaxable),
      ltcg_112a_tax: Math.round(ltcg112aTax),
      ltcg_other_tax: Math.round(ltcgOtherTax),
      total_special_cg_tax: Math.round(specialCgTax),
    },
    rebate_87a: rebate87a,
    marginal_relief_87a: marginalRelief87a,
    tax_after_rebate: Math.round(taxBeforeSurcharge),
    surcharge_rate_percent: Math.round(surchargeRate * 10000) / 100,
    gross_surcharge: Math.round(grossSurcharge),
    surcharge_marginal_relief: Math.round(surchargeRelief),
    surcharge: Math.round(netSurcharge),
    cess_rate_percent: 4,
    cess: Math.round(cess),
    final_tax_payable: finalTax,
    effective_tax_rate: grossTotal > 0 ? Math.round((finalTax / grossTotal) * 10000) / 100 : 0,
    marginal_slab_rate: marginalRate,
    monthly_tax_equivalent: Math.round(finalTax / 12),
  };
}

export function compareRegimesFallback(payload: {
  income: Record<string, any>;
  deductions: Record<string, any>;
  profile: Record<string, any>;
  financial_year: string;
}) {
  const fy = payload.financial_year || '2025-26';
  const rules = getRulesFallback(fy);
  const incSummary = aggregateIncome(payload.income || {});
  const oldRes = calculateSingleRegime(incSummary, payload.deductions || {}, payload.profile || {}, fy, 'old');
  const newRes = calculateSingleRegime(incSummary, payload.deductions || {}, payload.profile || {}, fy, 'new');

  const recommended = newRes.final_tax_payable <= oldRes.final_tax_payable ? 'new' : 'old';
  const savings = Math.abs(oldRes.final_tax_payable - newRes.final_tax_payable);
  const reason =
    recommended === 'new'
      ? savings === 0
        ? `Both regimes result in identical tax liability of ${formatINR(newRes.final_tax_payable)} for ${rules.label}. The New Tax Regime (Section 115BAC) is recommended as the default regime.`
        : `The New Tax Regime saves ${formatINR(savings)} compared to the Old Tax Regime for ${rules.label}.`
      : `The Old Tax Regime saves ${formatINR(savings)} compared to the New Tax Regime for ${rules.label} because your eligible deductions total ${formatINR(oldRes.total_deductions)}.`;

  return {
    financial_year: fy,
    assessment_year: rules.assessment_year,
    fy_label: rules.label,
    income_summary: incSummary,
    old_regime: oldRes,
    new_regime: newRes,
    recommended_regime: recommended,
    estimated_savings: savings,
    recommendation_reason: reason,
    assumptions: [
      `Calculations follow verified Indian Income Tax provisions for ${rules.label}.`,
      `Taxpayer residential status: ${String(payload.profile?.residential_status || 'resident')}, Age: ${Number(payload.profile?.age || 32)} years.`,
      'Health & Education Cess is applied at 4% on Income Tax plus Surcharge.',
      'Section 87A rebate applies only to Resident Individuals and excludes special-rate capital gains u/s 111A/112A.',
      'This calculation is an educational planning estimate and does not constitute an official Income Tax assessment.',
    ],
  };
}

export function optimizeTaxPlanFallback(payload: {
  income: Record<string, any>;
  deductions: Record<string, any>;
  profile: Record<string, any>;
  financial_year: string;
}) {
  const fy = payload.financial_year || '2025-26';
  const rules = getRulesFallback(fy);
  const baseline = compareRegimesFallback(payload);
  const deductions = payload.deductions || {};
  const profile = payload.profile || {};
  const age = Number(profile.age || 32);
  const isSenior = age >= 60;
  const parentsSenior = Boolean(deductions.parents_senior_citizen);
  const salary = baseline.income_summary.salary_income;
  const basicPlusDa = num(deductions.basic_plus_da) || salary * 0.5;
  const lim = rules.old_regime.deduction_limits;

  const candidates = [
    {
      key: 'sec_80c',
      section: 'Section 80C',
      title: 'EPF / PPF / ELSS / Life Insurance',
      max_limit: lim.sec_80c,
      current: num(deductions.sec_80c),
      regimes: ['old'],
      eligibility: 'Individuals & HUFs opting for Old Tax Regime. Lock-in periods apply.',
      guidance: 'Consider only if aligned with your long-term savings goals.',
    },
    {
      key: 'sec_80ccd_1b',
      section: 'Section 80CCD(1B)',
      title: 'Additional NPS Tier-I Contribution',
      max_limit: lim.sec_80ccd_1b,
      current: num(deductions.sec_80ccd_1b),
      regimes: ['old'],
      eligibility: 'Over and above ₹1.5L Section 80C limit under Old Regime.',
      guidance: 'Evaluate retirement lock-in before contributing.',
    },
    {
      key: 'sec_80ccd_2',
      section: 'Section 80CCD(2)',
      title: 'Employer NPS Contribution (Salary Restructuring)',
      max_limit: salary > 0 ? Math.round(basicPlusDa * rules.new_regime.employer_nps_80ccd2_rate) : 0,
      current: num(deductions.sec_80ccd_2),
      regimes: ['new', 'old'],
      eligibility: 'Salaried employees in BOTH New Regime (up to 14% Basic+DA) and Old Regime (up to 10%).',
      guidance: 'Valid in the New Tax Regime; requires employer payroll participation.',
    },
    {
      key: 'sec_80d_self',
      section: 'Section 80D (Self & Family)',
      title: 'Health Insurance Premium (Self, Spouse & Children)',
      max_limit: isSenior ? lim.sec_80d_self_senior : lim.sec_80d_self_below_60,
      current: num(deductions.sec_80d_self),
      regimes: ['old'],
      eligibility: 'Health insurance premiums + preventive check-up under Old Regime.',
      guidance: 'Prioritize adequate medical coverage first, tax deduction second.',
    },
    {
      key: 'sec_80d_parents',
      section: 'Section 80D (Parents)',
      title: 'Health Insurance Premium (Parents)',
      max_limit: parentsSenior ? lim.sec_80d_parents_senior : lim.sec_80d_parents_below_60,
      current: num(deductions.sec_80d_parents),
      regimes: ['old'],
      eligibility: 'Health insurance for parents under Old Regime.',
      guidance: 'Covers parents medical insurance or senior citizen medical expenses.',
    },
  ];

  const opportunities: any[] = [];
  const optimizedDeductions = { ...deductions };

  for (const c of candidates) {
    const unused = Math.max(0, c.max_limit - c.current);
    if (unused <= 0) continue;
    const afterSingle = compareRegimesFallback({
      ...payload,
      deductions: { ...deductions, [c.key]: c.max_limit },
    });
    const beforeBest = Math.min(baseline.old_regime.final_tax_payable, baseline.new_regime.final_tax_payable);
    const afterBest = Math.min(afterSingle.old_regime.final_tax_payable, afterSingle.new_regime.final_tax_payable);

    opportunities.push({
      section: c.section,
      title: c.title,
      current_amount: Math.round(c.current),
      statutory_limit: Math.round(c.max_limit),
      unused_headroom: Math.round(unused),
      applicable_regimes: c.regimes,
      estimated_old_regime_tax_saved: Math.max(0, baseline.old_regime.final_tax_payable - afterSingle.old_regime.final_tax_payable),
      estimated_overall_best_tax_saved: Math.max(0, beforeBest - afterBest),
      eligibility: c.eligibility,
      suitability_note: c.guidance,
    });
    optimizedDeductions[c.key] = c.max_limit;
  }

  const afterAll = compareRegimesFallback({ ...payload, deductions: optimizedDeductions });
  const beforeLowest = Math.min(baseline.old_regime.final_tax_payable, baseline.new_regime.final_tax_payable);
  const afterLowest = Math.min(afterAll.old_regime.final_tax_payable, afterAll.new_regime.final_tax_payable);

  return {
    financial_year: fy,
    before_optimization: {
      recommended_regime: baseline.recommended_regime,
      old_regime_tax: baseline.old_regime.final_tax_payable,
      new_regime_tax: baseline.new_regime.final_tax_payable,
      lowest_tax: beforeLowest,
    },
    after_optimization: {
      recommended_regime: afterAll.recommended_regime,
      old_regime_tax: afterAll.old_regime.final_tax_payable,
      new_regime_tax: afterAll.new_regime.final_tax_payable,
      lowest_tax: afterLowest,
    },
    total_potential_additional_savings: Math.max(0, beforeLowest - afterLowest),
    opportunities,
    disclaimer:
      'Statutory limits shown reflect Income Tax rules for the selected financial year. Never commit funds to lock-in instruments solely for tax deductions.',
  };
}
