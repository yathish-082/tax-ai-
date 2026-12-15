import unittest
from tax_calculator import compare_regimes, optimize_tax_plan, calculate_hra_exemption


class TestIndianTaxEngineFY2526(unittest.TestCase):
    def test_new_regime_zero_tax_up_to_1275000_salaried(self):
        res = compare_regimes(
            {"salary_income": 1275000},
            {},
            {"age": 30, "residential_status": "resident"},
            "2025-26",
        )
        new_r = res["new_regime"]
        self.assertEqual(new_r["total_deductions"], 75000)
        self.assertEqual(new_r["taxable_income"], 1200000)
        self.assertEqual(new_r["slab_tax"], 60000)
        self.assertEqual(new_r["rebate_87a"], 60000)
        self.assertEqual(new_r["final_tax_payable"], 0)

    def test_new_regime_87a_marginal_relief(self):
        # Salary 12,85,000 -> std ded 75,000 -> taxable 12,10,000
        # Slab tax = 61,500. Excess over 12L = 10,000 -> tax after relief = 10,000 + 4% cess = 10,400
        res = compare_regimes(
            {"salary_income": 1285000},
            {},
            {"age": 32, "residential_status": "resident"},
            "2025-26",
        )
        new_r = res["new_regime"]
        self.assertEqual(new_r["taxable_income"], 1210000)
        self.assertEqual(new_r["marginal_relief_87a"], 51500)
        self.assertEqual(new_r["tax_after_rebate"], 10000)
        self.assertEqual(new_r["cess"], 400)
        self.assertEqual(new_r["final_tax_payable"], 10400)

    def test_old_regime_beats_new_with_high_deductions(self):
        res = compare_regimes(
            {"salary_income": 1800000, "savings_interest": 12000},
            {
                "basic_plus_da": 900000,
                "hra_received": 360000,
                "rent_paid": 420000,
                "is_metro": True,
                "sec_80c": 150000,
                "sec_80ccd_1b": 50000,
                "sec_80d_self": 25000,
                "sec_80d_parents": 50000,
                "parents_senior_citizen": True,
                "sec_24b": 200000,
            },
            {"age": 35, "residential_status": "resident"},
            "2025-26",
        )
        self.assertEqual(res["recommended_regime"], "old")
        self.assertGreater(res["estimated_savings"], 0)
        self.assertGreater(res["old_regime"]["total_deductions"], 700000)

    def test_senior_and_super_senior_old_regime_slabs(self):
        senior = compare_regimes({"interest_income": 500000}, {"sec_80tta_ttb": 50000}, {"age": 65, "residential_status": "resident"}, "2025-26")
        # 5,00,000 - 50,000 (80TTB) = 4,50,000 -> 87A rebate makes tax 0
        self.assertEqual(senior["old_regime"]["final_tax_payable"], 0)

        super_sr = compare_regimes({"interest_income": 800000}, {"sec_80tta_ttb": 50000}, {"age": 82, "residential_status": "resident"}, "2025-26")
        # Taxable 7,50,000: 0-5L nil, 5L-7.5L @20% = 50,000 + 4% cess = 52,000
        self.assertEqual(super_sr["old_regime"]["taxable_income"], 750000)
        self.assertEqual(super_sr["old_regime"]["final_tax_payable"], 52000)

    def test_surcharge_and_marginal_relief_at_5050000(self):
        # Business income 50,50,000 -> New Regime: slab tax 10,95,000, gross surcharge 1,09,500
        # Max tax+surcharge = tax(50L)=10,80,000 + 50,000 = 11,30,000
        # Cess 4% on 11,30,000 = 45,200 -> Final = 11,75,200
        res = compare_regimes({"business_income": 5050000}, {}, {"age": 40, "residential_status": "resident"}, "2025-26")
        new_r = res["new_regime"]
        self.assertEqual(new_r["surcharge_rate_percent"], 10)
        self.assertGreater(new_r["surcharge_marginal_relief"], 0)
        self.assertEqual(new_r["final_tax_payable"], 1175200)

    def test_capital_gains_no_87a_rebate_on_special_rate(self):
        res = compare_regimes(
            {"salary_income": 800000, "stcg_111a": 200000, "ltcg_112a": 225000},
            {},
            {"age": 29, "residential_status": "resident"},
            "2025-26",
        )
        new_r = res["new_regime"]
        # Normal taxable = 7,25,000 -> rebate covers normal tax
        # STCG 2L @ 20% = 40,000; LTCG 2.25L - 1.25L = 1L @ 12.5% = 12,500 -> CG tax = 52,500 + 4% cess = 54,600
        self.assertEqual(new_r["capital_gains_tax"]["total_special_cg_tax"], 52500)
        self.assertEqual(new_r["final_tax_payable"], 54600)

    def test_hra_formula_metro_vs_non_metro(self):
        metro = calculate_hra_exemption({"basic_plus_da": 600000, "hra_received": 300000, "rent_paid": 240000, "is_metro": True})
        # min(300000, 240000 - 60000 = 180000, 300000) = 180000
        self.assertEqual(metro["eligible"], 180000)
        non_metro = calculate_hra_exemption({"basic_plus_da": 600000, "hra_received": 300000, "rent_paid": 360000, "is_metro": False})
        # min(300000, 300000, 240000) = 240000
        self.assertEqual(non_metro["eligible"], 240000)

    def test_optimization_engine_finds_opportunities(self):
        opt = optimize_tax_plan(
            {"salary_income": 2000000},
            {"sec_80c": 50000, "basic_plus_da": 1000000},
            {"age": 32, "residential_status": "resident"},
            "2025-26",
        )
        self.assertGreater(len(opt["opportunities"]), 0)
        self.assertGreater(opt["total_potential_additional_savings"], 0)


if __name__ == "__main__":
    unittest.main()
