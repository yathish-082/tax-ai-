"""
Verified Indian Income Tax statutory rules separated by Financial Year.
Sources: Finance Act 2024 & Finance Act 2025 (Union Budget 2025) provisions.
"""

from typing import Dict, Any

TAX_RULES_BY_FY: Dict[str, Dict[str, Any]] = {
    "2025-26": {
        "financial_year": "2025-26",
        "assessment_year": "2026-27",
        "label": "FY 2025-26 (AY 2026-27)",
        "new_regime": {
            "name": "New Tax Regime (Section 115BAC)",
            "is_default": True,
            "standard_deduction_salary": 75000,
            "standard_deduction_family_pension_max": 25000,
            "slabs": [
                {"upto": 400000, "rate": 0.00, "label": "Up to ₹4,00,000"},
                {"upto": 800000, "rate": 0.05, "label": "₹4,00,001 – ₹8,00,000"},
                {"upto": 1200000, "rate": 0.10, "label": "₹8,00,001 – ₹12,00,000"},
                {"upto": 1600000, "rate": 0.15, "label": "₹12,00,001 – ₹16,00,000"},
                {"upto": 2000000, "rate": 0.20, "label": "₹16,00,001 – ₹20,00,000"},
                {"upto": 2400000, "rate": 0.25, "label": "₹20,00,001 – ₹24,00,000"},
                {"upto": None, "rate": 0.30, "label": "Above ₹24,00,000"},
            ],
            "rebate_87a": {
                "income_limit": 1200000,
                "max_rebate": 60000,
                "marginal_relief_applicable": True,
                "excludes_special_rate_cg": True,
            },
            "max_surcharge_rate": 0.25,
            "employer_nps_80ccd2_rate": 0.14,
            "cess_rate": 0.04,
        },
        "old_regime": {
            "name": "Old Tax Regime",
            "is_default": False,
            "standard_deduction_salary": 50000,
            "professional_tax_max": 2500,
            "slabs_by_age": {
                "below_60": [
                    {"upto": 250000, "rate": 0.00, "label": "Up to ₹2,50,000"},
                    {"upto": 500000, "rate": 0.05, "label": "₹2,50,001 – ₹5,00,000"},
                    {"upto": 1000000, "rate": 0.20, "label": "₹5,00,001 – ₹10,00,000"},
                    {"upto": None, "rate": 0.30, "label": "Above ₹10,00,000"},
                ],
                "senior_60_to_80": [
                    {"upto": 300000, "rate": 0.00, "label": "Up to ₹3,00,000"},
                    {"upto": 500000, "rate": 0.05, "label": "₹3,00,001 – ₹5,00,000"},
                    {"upto": 1000000, "rate": 0.20, "label": "₹5,00,001 – ₹10,00,000"},
                    {"upto": None, "rate": 0.30, "label": "Above ₹10,00,000"},
                ],
                "super_senior_80_plus": [
                    {"upto": 500000, "rate": 0.00, "label": "Up to ₹5,00,000"},
                    {"upto": 1000000, "rate": 0.20, "label": "₹5,00,001 – ₹10,00,000"},
                    {"upto": None, "rate": 0.30, "label": "Above ₹10,00,000"},
                ],
            },
            "rebate_87a": {
                "income_limit": 500000,
                "max_rebate": 12500,
                "marginal_relief_applicable": False,
                "excludes_special_rate_cg": False,
            },
            "max_surcharge_rate": 0.37,
            "employer_nps_80ccd2_rate": 0.10,
            "deduction_limits": {
                "sec_80c": 150000,
                "sec_80ccd_1b": 50000,
                "sec_80d_self_below_60": 25000,
                "sec_80d_self_senior": 50000,
                "sec_80d_parents_below_60": 25000,
                "sec_80d_parents_senior": 50000,
                "sec_24b_self_occupied": 200000,
                "sec_80tta": 10000,
                "sec_80ttb": 50000,
                "sec_80gg": 60000,
            },
            "cess_rate": 0.04,
        },
        "capital_gains": {
            "stcg_111a_rate": 0.20,
            "ltcg_112a_rate": 0.125,
            "ltcg_112a_exemption": 125000,
            "ltcg_other_rate": 0.125,
        },
        "surcharge_brackets": [
            {"threshold": 5000000, "rate": 0.10},
            {"threshold": 10000000, "rate": 0.15},
            {"threshold": 20000000, "rate": 0.25},
            {"threshold": 50000000, "rate": 0.37},
        ],
    },
    "2024-25": {
        "financial_year": "2024-25",
        "assessment_year": "2025-26",
        "label": "FY 2024-25 (AY 2025-26)",
        "new_regime": {
            "name": "New Tax Regime (Section 115BAC)",
            "is_default": True,
            "standard_deduction_salary": 75000,
            "standard_deduction_family_pension_max": 25000,
            "slabs": [
                {"upto": 300000, "rate": 0.00, "label": "Up to ₹3,00,000"},
                {"upto": 700000, "rate": 0.05, "label": "₹3,00,001 – ₹7,00,000"},
                {"upto": 1000000, "rate": 0.10, "label": "₹7,00,001 – ₹10,00,000"},
                {"upto": 1200000, "rate": 0.15, "label": "₹10,00,001 – ₹12,00,000"},
                {"upto": 1500000, "rate": 0.20, "label": "₹12,00,001 – ₹15,00,000"},
                {"upto": None, "rate": 0.30, "label": "Above ₹15,00,000"},
            ],
            "rebate_87a": {
                "income_limit": 700000,
                "max_rebate": 25000,
                "marginal_relief_applicable": True,
                "excludes_special_rate_cg": True,
            },
            "max_surcharge_rate": 0.25,
            "employer_nps_80ccd2_rate": 0.14,
            "cess_rate": 0.04,
        },
        "old_regime": {
            "name": "Old Tax Regime",
            "is_default": False,
            "standard_deduction_salary": 50000,
            "professional_tax_max": 2500,
            "slabs_by_age": {
                "below_60": [
                    {"upto": 250000, "rate": 0.00, "label": "Up to ₹2,50,000"},
                    {"upto": 500000, "rate": 0.05, "label": "₹2,50,001 – ₹5,00,000"},
                    {"upto": 1000000, "rate": 0.20, "label": "₹5,00,001 – ₹10,00,000"},
                    {"upto": None, "rate": 0.30, "label": "Above ₹10,00,000"},
                ],
                "senior_60_to_80": [
                    {"upto": 300000, "rate": 0.00, "label": "Up to ₹3,00,000"},
                    {"upto": 500000, "rate": 0.05, "label": "₹3,00,001 – ₹5,00,000"},
                    {"upto": 1000000, "rate": 0.20, "label": "₹5,00,001 – ₹10,00,000"},
                    {"upto": None, "rate": 0.30, "label": "Above ₹10,00,000"},
                ],
                "super_senior_80_plus": [
                    {"upto": 500000, "rate": 0.00, "label": "Up to ₹5,00,000"},
                    {"upto": 1000000, "rate": 0.20, "label": "₹5,00,001 – ₹10,00,000"},
                    {"upto": None, "rate": 0.30, "label": "Above ₹10,00,000"},
                ],
            },
            "rebate_87a": {
                "income_limit": 500000,
                "max_rebate": 12500,
                "marginal_relief_applicable": False,
                "excludes_special_rate_cg": False,
            },
            "max_surcharge_rate": 0.37,
            "employer_nps_80ccd2_rate": 0.10,
            "deduction_limits": {
                "sec_80c": 150000,
                "sec_80ccd_1b": 50000,
                "sec_80d_self_below_60": 25000,
                "sec_80d_self_senior": 50000,
                "sec_80d_parents_below_60": 25000,
                "sec_80d_parents_senior": 50000,
                "sec_24b_self_occupied": 200000,
                "sec_80tta": 10000,
                "sec_80ttb": 50000,
                "sec_80gg": 60000,
            },
            "cess_rate": 0.04,
        },
        "capital_gains": {
            "stcg_111a_rate": 0.20,
            "ltcg_112a_rate": 0.125,
            "ltcg_112a_exemption": 125000,
            "ltcg_other_rate": 0.125,
        },
        "surcharge_brackets": [
            {"threshold": 5000000, "rate": 0.10},
            {"threshold": 10000000, "rate": 0.15},
            {"threshold": 20000000, "rate": 0.25},
            {"threshold": 50000000, "rate": 0.37},
        ],
    },
}


def get_rules(financial_year: str = "2025-26") -> Dict[str, Any]:
    if financial_year not in TAX_RULES_BY_FY:
        return TAX_RULES_BY_FY["2025-26"]
    return TAX_RULES_BY_FY[financial_year]
