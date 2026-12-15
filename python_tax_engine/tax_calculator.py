"""
Modular Indian Income Tax calculation and optimisation engine.
All outputs are deterministic calculations based on statutory rules in tax_rules.py.
"""

from typing import Dict, Any, List, Tuple
from tax_rules import get_rules


def _num(value: Any) -> float:
    try:
        v = float(value or 0)
        return max(0.0, v) if v == v else 0.0
    except (TypeError, ValueError):
        return 0.0


def _signed_num(value: Any) -> float:
    try:
        v = float(value or 0)
        return v if v == v else 0.0
    except (TypeError, ValueError):
        return 0.0


def _round_inr(value: float) -> int:
    return int(round(value))


def get_age_category(age: int) -> str:
    if age >= 80:
        return "super_senior_80_plus"
    if age >= 60:
        return "senior_60_to_80"
    return "below_60"


def calculate_hra_exemption(deductions: Dict[str, Any]) -> Dict[str, Any]:
    """
    Computes HRA exemption u/s 10(13A) as:
    min(Actual HRA received, Rent Paid - 10% of Basic+DA, 50% Metro / 40% Non-Metro of Basic+DA).
    If user provides direct hra_exemption without detailed breakdown, uses direct value safely.
    """
    basic_plus_da = _num(deductions.get("basic_plus_da"))
    hra_received = _num(deductions.get("hra_received"))
    rent_paid = _num(deductions.get("rent_paid"))
    is_metro = bool(deductions.get("is_metro", True))
    direct_hra = _num(deductions.get("hra_exemption"))

    if basic_plus_da > 0 and hra_received > 0 and rent_paid > 0:
        cond1 = hra_received
        cond2 = max(0.0, rent_paid - 0.10 * basic_plus_da)
        cond3 = (0.50 if is_metro else 0.40) * basic_plus_da
        computed = min(cond1, cond2, cond3)
        return {
            "eligible": round(computed),
            "method": "computed_10_13a",
            "components": {
                "actual_hra": round(cond1),
                "rent_minus_10pct_basic": round(cond2),
                "metro_non_metro_cap": round(cond3),
            },
        }
    return {
        "eligible": round(direct_hra),
        "method": "direct_entry",
        "components": None,
    }


def aggregate_income(income: Dict[str, Any]) -> Dict[str, Any]:
    """
    Aggregates income across all 5 heads of Indian Income Tax:
    1. Salary
    2. House Property (rental net of municipal tax & 30% std deduction)
    3. Business / Profession (net taxable profit)
    4. Capital Gains (STCG 111A, LTCG 112A, Other CG)
    5. Other Sources (Savings interest, FD/RD interest, Dividend/Other)
    """
    salary_gross = _num(income.get("salary_income"))
    house_property_rent = _num(income.get("house_property_income"))
    business_income = _num(income.get("business_income"))

    stcg_111a = _num(income.get("stcg_111a"))
    ltcg_112a = _num(income.get("ltcg_112a"))
    ltcg_other = _num(income.get("capital_gains_other"))
    total_capital_gains = stcg_111a + ltcg_112a + ltcg_other

    savings_interest = _num(income.get("savings_interest"))
    fd_interest = _num(income.get("fd_interest"))
    other_interest_legacy = _num(income.get("interest_income"))
    # If only legacy interest_income is passed, treat as FD/general interest unless savings specified
    if savings_interest == 0 and fd_interest == 0 and other_interest_legacy > 0:
        fd_interest = other_interest_legacy
    total_interest = savings_interest + fd_interest

    other_income = _num(income.get("other_income"))
    exempt_allowances = _num(income.get("exempt_income"))

    gross_normal_income = (
        salary_gross + house_property_rent + business_income + total_interest + other_income
    )
    gross_total_income = gross_normal_income + total_capital_gains

    return {
        "salary_income": round(salary_gross),
        "house_property_income": round(house_property_rent),
        "business_income": round(business_income),
        "capital_gains": {
            "stcg_111a": round(stcg_111a),
            "ltcg_112a": round(ltcg_112a),
            "capital_gains_other": round(ltcg_other),
            "total": round(total_capital_gains),
        },
        "interest_income": {
            "savings_interest": round(savings_interest),
            "fd_interest": round(fd_interest),
            "total": round(total_interest),
        },
        "other_income": round(other_income),
        "exempt_income_note": round(exempt_allowances),
        "gross_normal_income": round(gross_normal_income),
        "gross_total_income": round(gross_total_income),
    }


def validate_deductions(
    deductions: Dict[str, Any],
    income_summary: Dict[str, Any],
    profile: Dict[str, Any],
    financial_year: str,
    regime: str,
) -> Dict[str, Any]:
    """
    Applies statutory caps and eligibility rules separately for Old Regime vs New Regime.
    """
    rules = get_rules(financial_year)
    salary_income = float(income_summary["salary_income"])
    gross_normal = float(income_summary["gross_normal_income"])
    age = int(profile.get("age", 32) or 32)
    is_senior = age >= 60
    parents_senior = bool(deductions.get("parents_senior_citizen", False))
    basic_plus_da = _num(deductions.get("basic_plus_da")) or (salary_income * 0.5)

    items: List[Dict[str, Any]] = []

    if regime == "new":
        nr = rules["new_regime"]
        # Standard deduction u/s 16(ia)
        std_cap = nr["standard_deduction_salary"]
        std_ded = min(salary_income, std_cap) if salary_income > 0 else 0.0
        items.append({
            "section": "Section 16(ia)",
            "title": "Standard Deduction (Salaried)",
            "entered": round(std_ded),
            "limit": std_cap,
            "allowed": round(std_ded),
            "eligible": salary_income > 0,
            "note": "₹75,000 flat deduction on salary income under New Regime.",
        })

        # Employer NPS 80CCD(2) - up to 14% of Basic + DA
        emp_nps_entered = _num(deductions.get("sec_80ccd_2"))
        emp_nps_limit = round(basic_plus_da * nr["employer_nps_80ccd2_rate"]) if salary_income > 0 else 0
        emp_nps_allowed = min(emp_nps_entered, emp_nps_limit) if salary_income > 0 else 0
        items.append({
            "section": "Section 80CCD(2)",
            "title": "Employer Contribution to NPS",
            "entered": round(emp_nps_entered),
            "limit": emp_nps_limit,
            "allowed": round(emp_nps_allowed),
            "eligible": salary_income > 0,
            "note": "Up to 14% of Basic + DA allowed under New Regime.",
        })

        # Non-applicable Chapter VI-A items shown transparently with 0 allowed
        for sec, label, val, note in [
            ("Section 10(13A)", "HRA Exemption", _num(deductions.get("hra_exemption")), "Not available under New Regime."),
            ("Section 80C", "PPF / ELSS / EPF / LIC", _num(deductions.get("sec_80c")), "Not available under New Regime."),
            ("Section 80CCD(1B)", "NPS Self Contribution", _num(deductions.get("sec_80ccd_1b")), "Not available under New Regime."),
            ("Section 80D", "Health Insurance Premium", _num(deductions.get("sec_80d_self")) + _num(deductions.get("sec_80d_parents")), "Not available under New Regime."),
            ("Section 24(b)", "Home Loan Interest (Self-Occupied)", _num(deductions.get("sec_24b")), "Self-occupied interest not allowed under New Regime."),
            ("Section 80E", "Education Loan Interest", _num(deductions.get("sec_80e")), "Not available under New Regime."),
            ("Section 80G", "Eligible Donations", _num(deductions.get("sec_80g")), "Not available under New Regime."),
        ]:
            items.append({
                "section": sec,
                "title": label,
                "entered": round(val),
                "limit": 0,
                "allowed": 0,
                "eligible": False,
                "note": note,
            })

        total_allowed = sum(x["allowed"] for x in items)
        return {
            "total_deductions": round(total_allowed),
            "salary_exemptions": round(std_ded),
            "chapter_via_deductions": round(emp_nps_allowed),
            "house_property_loss_setoff": 0,
            "items": items,
        }

    # OLD REGIME
    old_r = rules["old_regime"]
    limits = old_r["deduction_limits"]

    # 1. Salary Exemptions: Standard Deduction, Professional Tax, HRA, LTA
    std_cap = old_r["standard_deduction_salary"]
    std_ded = min(salary_income, std_cap) if salary_income > 0 else 0.0

    hra_res = calculate_hra_exemption(deductions)
    hra_allowed = min(float(hra_res["eligible"]), max(0.0, salary_income - std_ded)) if salary_income > 0 else 0.0

    prof_tax_entered = _num(deductions.get("professional_tax"))
    prof_tax_allowed = min(prof_tax_entered, old_r["professional_tax_max"]) if salary_income > 0 else 0.0

    lta_entered = _num(deductions.get("lta_exemption"))
    lta_allowed = min(lta_entered, max(0.0, salary_income - std_ded - hra_allowed)) if salary_income > 0 else 0.0

    # 2. Section 24(b) Home loan interest (Self-occupied up to ₹2,00,000 loss set-off u/s 71(3A))
    sec_24b_entered = _num(deductions.get("sec_24b"))
    sec_24b_allowed = min(sec_24b_entered, limits["sec_24b_self_occupied"])

    # 3. Chapter VI-A (capped at Gross Normal Income after salary exemptions & HP loss, cannot create loss)
    sec_80c_entered = _num(deductions.get("sec_80c"))
    sec_80c_allowed = min(sec_80c_entered, limits["sec_80c"])

    sec_80ccd_1b_entered = _num(deductions.get("sec_80ccd_1b"))
    sec_80ccd_1b_allowed = min(sec_80ccd_1b_entered, limits["sec_80ccd_1b"])

    emp_nps_entered = _num(deductions.get("sec_80ccd_2"))
    emp_nps_limit = round(basic_plus_da * old_r["employer_nps_80ccd2_rate"]) if salary_income > 0 else 0
    emp_nps_allowed = min(emp_nps_entered, emp_nps_limit) if salary_income > 0 else 0

    sec_80d_self_entered = _num(deductions.get("sec_80d_self"))
    sec_80d_self_cap = limits["sec_80d_self_senior"] if is_senior else limits["sec_80d_self_below_60"]
    sec_80d_self_allowed = min(sec_80d_self_entered, sec_80d_self_cap)

    sec_80d_parents_entered = _num(deductions.get("sec_80d_parents"))
    sec_80d_parents_cap = limits["sec_80d_parents_senior"] if parents_senior else limits["sec_80d_parents_below_60"]
    sec_80d_parents_allowed = min(sec_80d_parents_entered, sec_80d_parents_cap)

    sec_80e_entered = _num(deductions.get("sec_80e"))
    sec_80e_allowed = sec_80e_entered  # No upper monetary cap

    # 80G Donation: supports 50% or 100% category
    sec_80g_entered = _num(deductions.get("sec_80g"))
    sec_80g_mode = str(deductions.get("sec_80g_mode", "50_percent_no_limit"))
    if sec_80g_mode == "100_percent":
        sec_80g_allowed = sec_80g_entered
    elif sec_80g_mode == "50_percent_10_agti":
        approx_agti = max(0.0, gross_normal - std_ded - hra_allowed - prof_tax_allowed - lta_allowed - sec_24b_allowed)
        sec_80g_allowed = min(sec_80g_entered * 0.5, approx_agti * 0.10)
    else:
        sec_80g_allowed = sec_80g_entered * 0.5

    # 80TTA / 80TTB on interest income
    savings_int = float(income_summary["interest_income"]["savings_interest"])
    total_int = float(income_summary["interest_income"]["total"])
    sec_80tta_ttb_entered = _num(deductions.get("sec_80tta_ttb"))
    if is_senior:
        sec_80tta_ttb_cap = min(limits["sec_80ttb"], total_int if total_int > 0 else limits["sec_80ttb"])
        sec_80tta_ttb_label = "Section 80TTB (Senior Deposit Interest)"
    else:
        eligible_sav = savings_int if savings_int > 0 else total_int
        sec_80tta_ttb_cap = min(limits["sec_80tta"], eligible_sav if eligible_sav > 0 else limits["sec_80tta"])
        sec_80tta_ttb_label = "Section 80TTA (Savings Interest)"
    # Auto-apply if user entered 0 or explicit value, capped at actual interest if interest entered
    if sec_80tta_ttb_entered > 0:
        sec_80tta_ttb_allowed = min(sec_80tta_ttb_entered, limits["sec_80ttb"] if is_senior else limits["sec_80tta"])
    else:
        sec_80tta_ttb_allowed = min(savings_int, limits["sec_80tta"]) if not is_senior else min(total_int, limits["sec_80ttb"])

    other_ded_entered = _num(deductions.get("other_deductions"))
    other_ded_allowed = other_ded_entered

    salary_exemptions = std_ded + hra_allowed + prof_tax_allowed + lta_allowed
    remaining_normal_income = max(0.0, gross_normal - salary_exemptions - sec_24b_allowed)

    raw_chapter_via = (
        sec_80c_allowed
        + sec_80ccd_1b_allowed
        + emp_nps_allowed
        + sec_80d_self_allowed
        + sec_80d_parents_allowed
        + sec_80e_allowed
        + sec_80g_allowed
        + sec_80tta_ttb_allowed
        + other_ded_allowed
    )
    # Chapter VI-A cannot exceed normal taxable income (excluding LTCG/STCG)
    effective_chapter_via = min(raw_chapter_via, remaining_normal_income)

    items = [
        {
            "section": "Section 16(ia)",
            "title": "Standard Deduction",
            "entered": round(std_ded),
            "limit": std_cap,
            "allowed": round(std_ded),
            "eligible": salary_income > 0,
            "note": "₹50,000 flat deduction on salary income in Old Regime.",
        },
        {
            "section": "Section 10(13A)",
            "title": "HRA Exemption",
            "entered": round(_num(deductions.get("hra_exemption")) or hra_res["eligible"]),
            "limit": round(hra_res["eligible"]) if hra_res["method"] == "computed_10_13a" else None,
            "allowed": round(hra_allowed),
            "eligible": salary_income > 0,
            "note": "Minimum of actual HRA, rent minus 10% basic+DA, or 50%/40% of basic+DA.",
        },
        {
            "section": "Section 16(iii)",
            "title": "Professional Tax",
            "entered": round(prof_tax_entered),
            "limit": old_r["professional_tax_max"],
            "allowed": round(prof_tax_allowed),
            "eligible": salary_income > 0,
            "note": "State professional tax paid up to ₹2,500.",
        },
        {
            "section": "Section 10(5)",
            "title": "LTA Exemption",
            "entered": round(lta_entered),
            "limit": None,
            "allowed": round(lta_allowed),
            "eligible": salary_income > 0,
            "note": "Leave Travel Allowance for domestic travel (2 journeys in 4-year block).",
        },
        {
            "section": "Section 24(b)",
            "title": "Home Loan Interest",
            "entered": round(sec_24b_entered),
            "limit": limits["sec_24b_self_occupied"],
            "allowed": round(sec_24b_allowed),
            "eligible": True,
            "note": "Up to ₹2,00,000 for self-occupied property u/s 24(b) & 71(3A).",
        },
        {
            "section": "Section 80C",
            "title": "80C Investments (PPF/ELSS/EPF/LIC)",
            "entered": round(sec_80c_entered),
            "limit": limits["sec_80c"],
            "allowed": round(sec_80c_allowed),
            "eligible": True,
            "note": "Combined statutory cap of ₹1,50,000 under Section 80CCE.",
        },
        {
            "section": "Section 80CCD(1B)",
            "title": "Additional NPS Contribution",
            "entered": round(sec_80ccd_1b_entered),
            "limit": limits["sec_80ccd_1b"],
            "allowed": round(sec_80ccd_1b_allowed),
            "eligible": True,
            "note": "Additional ₹50,000 NPS Tier-I deduction over Section 80C.",
        },
        {
            "section": "Section 80CCD(2)",
            "title": "Employer NPS Contribution",
            "entered": round(emp_nps_entered),
            "limit": emp_nps_limit,
            "allowed": round(emp_nps_allowed),
            "eligible": salary_income > 0,
            "note": "Up to 10% of Basic + DA in Old Regime (14% for Govt).",
        },
        {
            "section": "Section 80D",
            "title": "Health Insurance (Self + Parents)",
            "entered": round(sec_80d_self_entered + sec_80d_parents_entered),
            "limit": sec_80d_self_cap + sec_80d_parents_cap,
            "allowed": round(sec_80d_self_allowed + sec_80d_parents_allowed),
            "eligible": True,
            "note": f"Self cap ₹{sec_80d_self_cap:,} + Parents cap ₹{sec_80d_parents_cap:,}.",
        },
        {
            "section": "Section 80E",
            "title": "Education Loan Interest",
            "entered": round(sec_80e_entered),
            "limit": None,
            "allowed": round(sec_80e_allowed),
            "eligible": True,
            "note": "100% of interest paid on higher education loan (max 8 years).",
        },
        {
            "section": "Section 80G",
            "title": "Charitable Donations",
            "entered": round(sec_80g_entered),
            "limit": None,
            "allowed": round(sec_80g_allowed),
            "eligible": True,
            "note": "50% or 100% of eligible charitable donations based on fund category.",
        },
        {
            "section": "Section 80TTB" if is_senior else "Section 80TTA",
            "title": sec_80tta_ttb_label,
            "entered": round(sec_80tta_ttb_entered or (total_int if is_senior else savings_int)),
            "limit": limits["sec_80ttb"] if is_senior else limits["sec_80tta"],
            "allowed": round(sec_80tta_ttb_allowed),
            "eligible": True,
            "note": "Up to ₹50,000 for seniors (80TTB) or ₹10,000 savings interest (80TTA).",
        },
        {
            "section": "Other Deductions",
            "title": "80DD / 80U / 80GG / Other",
            "entered": round(other_ded_entered),
            "limit": None,
            "allowed": round(other_ded_allowed),
            "eligible": True,
            "note": "Other eligible Chapter VI-A deductions.",
        },
    ]

    total_deductions = min(gross_normal, salary_exemptions + sec_24b_allowed + effective_chapter_via)

    return {
        "total_deductions": round(total_deductions),
        "salary_exemptions": round(salary_exemptions),
        "chapter_via_deductions": round(effective_chapter_via),
        "house_property_loss_setoff": round(sec_24b_allowed),
        "hra_breakdown": hra_res,
        "items": items,
    }


def calculate_slab_tax(taxable_normal_income: float, slabs: List[Dict[str, Any]]) -> Tuple[float, List[Dict[str, Any]]]:
    """Computes slab-by-slab income tax for normal taxable income."""
    prev_limit = 0.0
    total_tax = 0.0
    breakdown: List[Dict[str, Any]] = []

    for slab in slabs:
        upper = slab["upto"]
        rate = slab["rate"]
        if taxable_normal_income <= prev_limit:
            taxable_in_slab = 0.0
        elif upper is None:
            taxable_in_slab = taxable_normal_income - prev_limit
        else:
            taxable_in_slab = min(taxable_normal_income, float(upper)) - prev_limit

        tax_in_slab = taxable_in_slab * rate
        total_tax += tax_in_slab
        breakdown.append({
            "slab": slab["label"],
            "rate_percent": round(rate * 100, 2),
            "taxable_amount": round(taxable_in_slab),
            "tax": round(tax_in_slab),
        })
        if upper is not None:
            prev_limit = float(upper)

    return total_tax, breakdown


def calculate_capital_gains_tax(
    stcg_111a: float, ltcg_112a: float, ltcg_other: float, rules: Dict[str, Any]
) -> Dict[str, Any]:
    cg_rules = rules["capital_gains"]
    stcg_tax = stcg_111a * cg_rules["stcg_111a_rate"]
    ltcg_112a_taxable = max(0.0, ltcg_112a - cg_rules["ltcg_112a_exemption"])
    ltcg_112a_tax = ltcg_112a_taxable * cg_rules["ltcg_112a_rate"]
    ltcg_other_tax = ltcg_other * cg_rules["ltcg_other_rate"]
    total_cg_tax = stcg_tax + ltcg_112a_tax + ltcg_other_tax

    return {
        "stcg_111a_tax": round(stcg_tax),
        "ltcg_112a_taxable": round(ltcg_112a_taxable),
        "ltcg_112a_tax": round(ltcg_112a_tax),
        "ltcg_other_tax": round(ltcg_other_tax),
        "total_special_cg_tax": round(total_cg_tax),
    }


def calculate_rebate_and_marginal_relief(
    normal_tax: float,
    normal_taxable_income: float,
    total_taxable_income: float,
    regime_rules: Dict[str, Any],
    is_resident: bool,
) -> Dict[str, Any]:
    """
    Computes Section 87A Rebate and Marginal Relief (for New Regime u/s 87A).
    """
    rebate_cfg = regime_rules["rebate_87a"]
    if not is_resident or normal_tax <= 0:
        return {"rebate_87a": 0, "marginal_relief_87a": 0, "normal_tax_after_rebate": round(normal_tax)}

    income_for_check = (
        normal_taxable_income if rebate_cfg["excludes_special_rate_cg"] else total_taxable_income
    )
    limit = float(rebate_cfg["income_limit"])
    max_rebate = float(rebate_cfg["max_rebate"])

    if income_for_check <= limit:
        rebate = min(normal_tax, max_rebate)
        return {
            "rebate_87a": round(rebate),
            "marginal_relief_87a": 0,
            "normal_tax_after_rebate": round(max(0.0, normal_tax - rebate)),
        }

    # Marginal relief under Section 87A (New Regime when income slightly exceeds ₹12L / ₹7L)
    if rebate_cfg["marginal_relief_applicable"]:
        excess_income = income_for_check - limit
        if normal_tax > excess_income:
            relief = normal_tax - excess_income
            return {
                "rebate_87a": 0,
                "marginal_relief_87a": round(relief),
                "normal_tax_after_rebate": round(excess_income),
            }

    return {
        "rebate_87a": 0,
        "marginal_relief_87a": 0,
        "normal_tax_after_rebate": round(normal_tax),
    }


def _surcharge_rate_for_income(income: float, max_rate: float, brackets: List[Dict[str, Any]]) -> float:
    rate = 0.0
    for b in brackets:
        if income > b["threshold"]:
            rate = min(b["rate"], max_rate)
    return rate


def calculate_surcharge_and_marginal_relief(
    normal_tax_after_rebate: float,
    special_cg_tax: float,
    normal_taxable_income: float,
    total_taxable_income: float,
    slabs: List[Dict[str, Any]],
    regime_rules: Dict[str, Any],
    rules: Dict[str, Any],
) -> Dict[str, Any]:
    """
    Computes Surcharge and Surcharge Marginal Relief at ₹50L, ₹1Cr, ₹2Cr, ₹5Cr thresholds.
    Note: Surcharge on STCG 111A & LTCG 112A is capped at 15%.
    """
    base_tax = normal_tax_after_rebate + special_cg_tax
    if base_tax <= 0 or total_taxable_income <= 5000000:
        return {"surcharge_rate": 0, "gross_surcharge": 0, "surcharge_marginal_relief": 0, "net_surcharge": 0}

    max_rate = regime_rules["max_surcharge_rate"]
    brackets = rules["surcharge_brackets"]
    rate = _surcharge_rate_for_income(total_taxable_income, max_rate, brackets)
    cg_rate = min(rate, 0.15)
    gross_surcharge = normal_tax_after_rebate * rate + special_cg_tax * cg_rate

    # Find the immediate crossed threshold for marginal relief
    crossed_threshold = 0.0
    prev_rate = 0.0
    for b in brackets:
        if total_taxable_income > b["threshold"]:
            crossed_threshold = float(b["threshold"])
        else:
            break
    for b in brackets:
        if b["threshold"] < crossed_threshold:
            prev_rate = min(b["rate"], max_rate)

    # Approximate tax at threshold proportionally on normal vs CG if mixed, exact on normal income
    if crossed_threshold > 0:
        excess_over_threshold = total_taxable_income - crossed_threshold
        # Allocate threshold income across normal & special CG conservatively
        if total_taxable_income > 0:
            ratio = normal_taxable_income / total_taxable_income
        else:
            ratio = 1.0
        threshold_normal_income = crossed_threshold * ratio
        threshold_cg_tax = special_cg_tax * (crossed_threshold / total_taxable_income) if total_taxable_income > 0 else 0.0
        threshold_normal_tax, _ = calculate_slab_tax(threshold_normal_income, slabs)
        threshold_prev_cg_rate = min(prev_rate, 0.15)
        tax_at_threshold = (threshold_normal_tax * (1 + prev_rate)) + (threshold_cg_tax * (1 + threshold_prev_cg_rate))
        max_tax_plus_surcharge = tax_at_threshold + excess_over_threshold
        actual_tax_plus_surcharge = base_tax + gross_surcharge
        if actual_tax_plus_surcharge > max_tax_plus_surcharge:
            marginal_relief = actual_tax_plus_surcharge - max_tax_plus_surcharge
            net_surcharge = max(0.0, gross_surcharge - marginal_relief)
            return {
                "surcharge_rate": round(rate * 100, 2),
                "gross_surcharge": round(gross_surcharge),
                "surcharge_marginal_relief": round(marginal_relief),
                "net_surcharge": round(net_surcharge),
            }

    return {
        "surcharge_rate": round(rate * 100, 2),
        "gross_surcharge": round(gross_surcharge),
        "surcharge_marginal_relief": 0,
        "net_surcharge": round(gross_surcharge),
    }


def calculate_single_regime(
    income_summary: Dict[str, Any],
    deductions: Dict[str, Any],
    profile: Dict[str, Any],
    financial_year: str,
    regime: str,
) -> Dict[str, Any]:
    rules = get_rules(financial_year)
    regime_rules = rules["new_regime"] if regime == "new" else rules["old_regime"]
    age = int(profile.get("age", 32) or 32)
    is_resident = str(profile.get("residential_status", "resident")).lower() == "resident"
    age_cat = get_age_category(age)

    slabs = regime_rules["slabs"] if regime == "new" else regime_rules["slabs_by_age"][age_cat]

    validated_ded = validate_deductions(deductions, income_summary, profile, financial_year, regime)

    gross_normal = float(income_summary["gross_normal_income"])
    normal_taxable_income = max(0.0, gross_normal - float(validated_ded["total_deductions"]))

    cg = income_summary["capital_gains"]
    cg_tax_info = calculate_capital_gains_tax(
        float(cg["stcg_111a"]), float(cg["ltcg_112a"]), float(cg["capital_gains_other"]), rules
    )
    total_cg_income = float(cg["total"])
    total_taxable_income = normal_taxable_income + total_cg_income

    normal_slab_tax, slab_breakdown = calculate_slab_tax(normal_taxable_income, slabs)

    rebate_info = calculate_rebate_and_marginal_relief(
        normal_slab_tax,
        normal_taxable_income,
        total_taxable_income,
        regime_rules,
        is_resident,
    )

    normal_tax_after_rebate = float(rebate_info["normal_tax_after_rebate"])
    special_cg_tax = float(cg_tax_info["total_special_cg_tax"])
    tax_before_surcharge = normal_tax_after_rebate + special_cg_tax

    surcharge_info = calculate_surcharge_and_marginal_relief(
        normal_tax_after_rebate,
        special_cg_tax,
        normal_taxable_income,
        total_taxable_income,
        slabs,
        regime_rules,
        rules,
    )

    tax_plus_surcharge = tax_before_surcharge + float(surcharge_info["net_surcharge"])
    cess = tax_plus_surcharge * regime_rules["cess_rate"]
    final_tax_payable = _round_inr(tax_plus_surcharge + cess)

    gross_total_income = float(income_summary["gross_total_income"])
    effective_rate = round((final_tax_payable / gross_total_income) * 100, 2) if gross_total_income > 0 else 0.0

    # Marginal slab rate for normal income
    marginal_rate = 0.0
    for s in slabs:
        if s["upto"] is None or normal_taxable_income <= s["upto"]:
            marginal_rate = s["rate"] * 100
            break

    return {
        "regime": regime,
        "regime_name": regime_rules["name"],
        "financial_year": financial_year,
        "assessment_year": rules["assessment_year"],
        "age_category": age_cat,
        "gross_total_income": round(gross_total_income),
        "gross_normal_income": round(gross_normal),
        "total_deductions": validated_ded["total_deductions"],
        "deduction_breakdown": validated_ded["items"],
        "normal_taxable_income": round(normal_taxable_income),
        "capital_gains_taxable": round(total_cg_income),
        "taxable_income": round(total_taxable_income),
        "slab_tax": round(normal_slab_tax),
        "slab_breakdown": slab_breakdown,
        "capital_gains_tax": cg_tax_info,
        "rebate_87a": rebate_info["rebate_87a"],
        "marginal_relief_87a": rebate_info["marginal_relief_87a"],
        "tax_after_rebate": round(tax_before_surcharge),
        "surcharge_rate_percent": surcharge_info["surcharge_rate"],
        "gross_surcharge": surcharge_info["gross_surcharge"],
        "surcharge_marginal_relief": surcharge_info["surcharge_marginal_relief"],
        "surcharge": surcharge_info["net_surcharge"],
        "cess_rate_percent": 4,
        "cess": _round_inr(cess),
        "final_tax_payable": final_tax_payable,
        "effective_tax_rate": effective_rate,
        "marginal_slab_rate": marginal_rate,
        "monthly_tax_equivalent": _round_inr(final_tax_payable / 12.0),
    }


def compare_regimes(
    income_data: Dict[str, Any],
    deductions_data: Dict[str, Any],
    profile: Dict[str, Any],
    financial_year: str = "2025-26",
) -> Dict[str, Any]:
    rules = get_rules(financial_year)
    income_summary = aggregate_income(income_data)
    old_res = calculate_single_regime(income_summary, deductions_data, profile, financial_year, "old")
    new_res = calculate_single_regime(income_summary, deductions_data, profile, financial_year, "new")

    old_tax = old_res["final_tax_payable"]
    new_tax = new_res["final_tax_payable"]

    if new_tax <= old_tax:
        recommended = "new"
        savings = old_tax - new_tax
        if savings == 0:
            reason = (
                f"Both regimes result in identical tax liability of ₹{new_tax:,} for {rules['label']}. "
                "The New Tax Regime (Section 115BAC) is recommended as the default regime with simpler compliance and no lock-in investment proofs required."
            )
        else:
            reason = (
                f"The New Tax Regime saves ₹{savings:,} compared to the Old Tax Regime for {rules['label']} "
                f"(lower slab rates and ₹{rules['new_regime']['standard_deduction_salary']:,} standard deduction outweigh your current ₹{old_res['total_deductions']:,} Old Regime deductions)."
            )
    else:
        recommended = "old"
        savings = new_tax - old_tax
        reason = (
            f"The Old Tax Regime saves ₹{savings:,} compared to the New Tax Regime for {rules['label']} "
            f"because your eligible deductions & exemptions total ₹{old_res['total_deductions']:,}, offsetting the higher Old Regime slab rates."
        )

    return {
        "financial_year": financial_year,
        "assessment_year": rules["assessment_year"],
        "fy_label": rules["label"],
        "income_summary": income_summary,
        "old_regime": old_res,
        "new_regime": new_res,
        "recommended_regime": recommended,
        "estimated_savings": savings,
        "recommendation_reason": reason,
        "assumptions": [
            f"Calculations follow verified Indian Income Tax provisions for {rules['label']}.",
            f"Taxpayer residential status: {str(profile.get('residential_status', 'resident')).title()}, Age: {int(profile.get('age', 32) or 32)} years.",
            "Health & Education Cess is applied at 4% on Income Tax plus Surcharge.",
            "Section 87A rebate applies only to Resident Individuals and excludes special-rate capital gains u/s 111A/112A.",
            "This calculation is an educational planning estimate and does not constitute an official Income Tax assessment or statutory filing.",
        ],
    }


def optimize_tax_plan(
    income_data: Dict[str, Any],
    deductions_data: Dict[str, Any],
    profile: Dict[str, Any],
    financial_year: str = "2025-26",
) -> Dict[str, Any]:
    """
    Identifies unused eligible deductions across both regimes and computes exact
    before-and-after tax impact for each opportunity.
    """
    baseline = compare_regimes(income_data, deductions_data, profile, financial_year)
    rules = get_rules(financial_year)
    age = int(profile.get("age", 32) or 32)
    is_senior = age >= 60
    parents_senior = bool(deductions_data.get("parents_senior_citizen", False))
    salary_income = float(baseline["income_summary"]["salary_income"])
    basic_plus_da = _num(deductions_data.get("basic_plus_da")) or (salary_income * 0.5)

    old_limits = rules["old_regime"]["deduction_limits"]
    opportunities: List[Dict[str, Any]] = []

    candidates = [
        {
            "key": "sec_80c",
            "section": "Section 80C",
            "title": "EPF / PPF / ELSS / Life Insurance",
            "max_limit": old_limits["sec_80c"],
            "current": _num(deductions_data.get("sec_80c")),
            "regimes": ["old"],
            "eligibility": "Individuals & HUFs opting for Old Tax Regime. Lock-in periods apply (3 yrs ELSS, 15 yrs PPF).",
            "guidance": "Consider only if aligned with your long-term savings goals and liquidity horizon.",
        },
        {
            "key": "sec_80ccd_1b",
            "section": "Section 80CCD(1B)",
            "title": "Additional NPS Tier-I Contribution",
            "max_limit": old_limits["sec_80ccd_1b"],
            "current": _num(deductions_data.get("sec_80ccd_1b")),
            "regimes": ["old"],
            "eligibility": "Over and above ₹1.5L Section 80C limit under Old Regime. Funds are locked until retirement (age 60).",
            "guidance": "Evaluate retirement lock-in and annuity rules before contributing solely for tax reduction.",
        },
        {
            "key": "sec_80ccd_2",
            "section": "Section 80CCD(2)",
            "title": "Employer NPS Contribution (Salary Restructuring)",
            "max_limit": round(basic_plus_da * rules["new_regime"]["employer_nps_80ccd2_rate"]) if salary_income > 0 else 0,
            "current": _num(deductions_data.get("sec_80ccd_2")),
            "regimes": ["new", "old"],
            "eligibility": "Salaried employees in BOTH New Regime (up to 14% Basic+DA) and Old Regime (up to 10% Basic+DA).",
            "guidance": "One of the few deductions valid in the New Tax Regime; requires employer payroll participation.",
        },
        {
            "key": "sec_80d_self",
            "section": "Section 80D (Self & Family)",
            "title": "Health Insurance Premium (Self, Spouse & Children)",
            "max_limit": old_limits["sec_80d_self_senior"] if is_senior else old_limits["sec_80d_self_below_60"],
            "current": _num(deductions_data.get("sec_80d_self")),
            "regimes": ["old"],
            "eligibility": "Health insurance premiums (non-cash) + ₹5,000 preventive check-up under Old Regime.",
            "guidance": "Prioritize adequate medical coverage for risk protection first, tax deduction second.",
        },
        {
            "key": "sec_80d_parents",
            "section": "Section 80D (Parents)",
            "title": "Health Insurance Premium (Parents)",
            "max_limit": old_limits["sec_80d_parents_senior"] if parents_senior else old_limits["sec_80d_parents_below_60"],
            "current": _num(deductions_data.get("sec_80d_parents")),
            "regimes": ["old"],
            "eligibility": "Health insurance for parents (₹50,000 if parents ≥60 yrs, ₹25,000 otherwise) under Old Regime.",
            "guidance": "Covers parents' medical insurance or senior citizen medical expenditure if uninsured.",
        },
    ]

    # Simulate maximizing all eligible Old & New opportunities
    optimized_deductions = dict(deductions_data)
    for c in candidates:
        unused = max(0.0, float(c["max_limit"]) - float(c["current"]))
        if unused <= 0:
            continue
        test_ded = dict(deductions_data)
        test_ded[c["key"]] = float(c["max_limit"])
        after_single = compare_regimes(income_data, test_ded, profile, financial_year)

        before_best = min(baseline["old_regime"]["final_tax_payable"], baseline["new_regime"]["final_tax_payable"])
        after_best = min(after_single["old_regime"]["final_tax_payable"], after_single["new_regime"]["final_tax_payable"])
        before_old = baseline["old_regime"]["final_tax_payable"]
        after_old = after_single["old_regime"]["final_tax_payable"]

        opportunities.append({
            "section": c["section"],
            "title": c["title"],
            "current_amount": round(c["current"]),
            "statutory_limit": round(c["max_limit"]),
            "unused_headroom": round(unused),
            "applicable_regimes": c["regimes"],
            "estimated_old_regime_tax_saved": max(0, before_old - after_old),
            "estimated_overall_best_tax_saved": max(0, before_best - after_best),
            "eligibility": c["eligibility"],
            "suitability_note": c["guidance"],
        })
        optimized_deductions[c["key"]] = float(c["max_limit"])

    after_all = compare_regimes(income_data, optimized_deductions, profile, financial_year)
    before_best_tax = min(baseline["old_regime"]["final_tax_payable"], baseline["new_regime"]["final_tax_payable"])
    after_best_tax = min(after_all["old_regime"]["final_tax_payable"], after_all["new_regime"]["final_tax_payable"])

    return {
        "financial_year": financial_year,
        "before_optimization": {
            "recommended_regime": baseline["recommended_regime"],
            "old_regime_tax": baseline["old_regime"]["final_tax_payable"],
            "new_regime_tax": baseline["new_regime"]["final_tax_payable"],
            "lowest_tax": before_best_tax,
        },
        "after_optimization": {
            "recommended_regime": after_all["recommended_regime"],
            "old_regime_tax": after_all["old_regime"]["final_tax_payable"],
            "new_regime_tax": after_all["new_regime"]["final_tax_payable"],
            "lowest_tax": after_best_tax,
        },
        "total_potential_additional_savings": max(0, before_best_tax - after_best_tax),
        "opportunities": opportunities,
        "disclaimer": (
            "Statutory limits shown reflect Income Tax rules for the selected financial year. "
            "Never commit funds to lock-in instruments solely for tax deductions; align every financial decision with cash-flow, risk tolerance, and life goals."
        ),
    }
