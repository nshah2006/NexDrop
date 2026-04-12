"""Unit tests for LEED normalization, thresholds, and deterministic inference."""

import unittest

from src.scoring.leed import (
    LEED_CERTIFIED,
    LEED_GOLD,
    LEED_NOT_CERTIFIED,
    LEED_PLATINUM,
    LEED_SILVER,
    classify_leed_level,
    leed_level_from_points,
    normalize_leed_level,
)


class LeedClassificationTests(unittest.TestCase):
    """Tests for deterministic LEED assignment behavior."""

    def test_normalize_text_levels(self) -> None:
        """Free-form LEED labels should map to canonical values."""
        self.assertEqual(normalize_leed_level(" leed_gold "), LEED_GOLD)
        self.assertEqual(normalize_leed_level("LEED platinum"), LEED_PLATINUM)
        self.assertEqual(normalize_leed_level("uncertified"), LEED_NOT_CERTIFIED)

    def test_points_threshold_mapping(self) -> None:
        """Point thresholds should follow Certified/Silver/Gold/Platinum rubric."""
        self.assertEqual(leed_level_from_points(39.9), LEED_NOT_CERTIFIED)
        self.assertEqual(leed_level_from_points(40), LEED_CERTIFIED)
        self.assertEqual(leed_level_from_points(50), LEED_SILVER)
        self.assertEqual(leed_level_from_points(60), LEED_GOLD)
        self.assertEqual(leed_level_from_points(80), LEED_PLATINUM)

    def test_inference_from_building_type_and_area(self) -> None:
        """Type and size signals should produce stable inferred levels."""
        warehouse_level = classify_leed_level(
            building_type="warehouse",
            city="Dallas",
            area_in_feet=120000,
            explicit_level=None,
            explicit_points=None,
            leed_flag=None,
            net_zero_water_goal=None,
            tax_credit_potential_30pct=None,
            scarcity_score_index=None,
            all_electric=None,
            renewable_energy_pct=None,
            embodied_carbon_reduction=None,
        )
        commercial_level = classify_leed_level(
            building_type="commercial",
            city="Austin",
            area_in_feet=300000,
            explicit_level=None,
            explicit_points=None,
            leed_flag=None,
            net_zero_water_goal=None,
            tax_credit_potential_30pct=None,
            scarcity_score_index=None,
            all_electric=None,
            renewable_energy_pct=None,
            embodied_carbon_reduction=None,
        )

        self.assertEqual(warehouse_level, LEED_CERTIFIED)
        self.assertEqual(commercial_level, LEED_GOLD)

    def test_inferred_platinum_requires_v5_signals(self) -> None:
        """Inferred Platinum should require all-electric + 100% renewable + embodied carbon reduction."""
        without_v5_signals = classify_leed_level(
            building_type="commercial",
            city="Austin",
            area_in_feet=1_200_000,
            explicit_level=None,
            explicit_points=None,
            leed_flag=None,
            net_zero_water_goal=True,
            tax_credit_potential_30pct=True,
            scarcity_score_index=0.9,
            all_electric=False,
            renewable_energy_pct=100,
            embodied_carbon_reduction=True,
        )
        with_v5_signals = classify_leed_level(
            building_type="commercial",
            city="Austin",
            area_in_feet=1_200_000,
            explicit_level=None,
            explicit_points=None,
            leed_flag=None,
            net_zero_water_goal=True,
            tax_credit_potential_30pct=True,
            scarcity_score_index=0.9,
            all_electric=True,
            renewable_energy_pct=100,
            embodied_carbon_reduction=True,
        )

        self.assertEqual(without_v5_signals, LEED_GOLD)
        self.assertEqual(with_v5_signals, LEED_PLATINUM)

    def test_leed_flag_overrides_non_certified_results(self) -> None:
        """LEED flag false should force Not Certified; true should floor at Certified."""
        forced_not_certified = classify_leed_level(
            building_type="commercial",
            city="Austin",
            area_in_feet=800000,
            explicit_level=None,
            explicit_points=95,
            leed_flag=False,
            net_zero_water_goal=True,
            tax_credit_potential_30pct=True,
            scarcity_score_index=0.95,
            all_electric=True,
            renewable_energy_pct=100,
            embodied_carbon_reduction=True,
        )
        forced_certified = classify_leed_level(
            building_type=None,
            city=None,
            area_in_feet=None,
            explicit_level=None,
            explicit_points=None,
            leed_flag=True,
            net_zero_water_goal=None,
            tax_credit_potential_30pct=None,
            scarcity_score_index=None,
            all_electric=None,
            renewable_energy_pct=None,
            embodied_carbon_reduction=None,
        )

        self.assertEqual(forced_not_certified, LEED_NOT_CERTIFIED)
        self.assertEqual(forced_certified, LEED_CERTIFIED)


if __name__ == "__main__":
    unittest.main()
