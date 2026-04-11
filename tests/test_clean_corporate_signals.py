"""Unit tests for corporate normalization and ESG scoring."""

import unittest

from src.clean.clean_corporate_signals import compute_esg_signal_score
from src.utils.normalize import normalize_company_name


class CorporateSignalCleaningTests(unittest.TestCase):
    """Tests for deterministic corporate enrichment transformations."""

    def test_company_name_normalization_strips_suffixes_and_punctuation(self) -> None:
        """Company-name normalization should remove punctuation and legal suffixes."""
        self.assertEqual(normalize_company_name("Acme, Inc."), "acme")
        self.assertEqual(normalize_company_name("Lone Star Water Co., LLC"), "lone star water")

    def test_esg_signal_score_deterministic_weighting(self) -> None:
        """ESG score should follow documented SBTi/LEED weighting on 0-1 scale."""
        self.assertEqual(compute_esg_signal_score(False, False), 0.0)
        self.assertEqual(compute_esg_signal_score(True, False), 0.6)
        self.assertEqual(compute_esg_signal_score(False, True), 0.4)
        self.assertEqual(compute_esg_signal_score(True, True), 1.0)


if __name__ == "__main__":
    unittest.main()
