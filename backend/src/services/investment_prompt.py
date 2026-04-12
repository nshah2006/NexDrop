"""Prompt engineering helpers for short NexDrop investment analysis outputs."""

from __future__ import annotations

import json
from typing import Any, Dict

# Keep the field list intentionally small and investment-focused so the model
# sees signal over noise and stays within the strict 150-character response cap.
_PRIORITY_FIELDS = (
    "viability_tier",
    "viability_score",
    "estimated_annual_savings_usd",
    "estimated_payback_years",
    "utility_cost_pressure_score",
    "policy_support_score",
    "tax_incentive_score",
    "esg_signal_score",
    "roof_area_sqft",
    "annual_rainfall_inches",
)


def _normalize_scalar(value: Any) -> Any:
    """Return JSON-safe scalar values while omitting empty/non-finite values."""
    if value is None:
        return None
    if isinstance(value, str):
        cleaned = value.strip()
        return cleaned or None
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        # Compact numeric precision helps keep model focus on summary generation
        # rather than overfitting to noisy decimal tails.
        return round(float(value), 4)
    return None


def select_investment_prompt_features(building_features: Dict[str, Any]) -> Dict[str, Any]:
    """Select only high-value fields that are present and non-null."""
    selected: Dict[str, Any] = {}
    for key in _PRIORITY_FIELDS:
        normalized = _normalize_scalar(building_features.get(key))
        if normalized is not None:
            selected[key] = normalized
    return selected


def has_relevant_investment_features(building_features: dict) -> bool:
    """Return True when at least one prompt-priority field is available."""
    if not isinstance(building_features, dict):
        return False
    return bool(select_investment_prompt_features(building_features))


def build_investment_prompt(building_features: dict) -> str:
    """
    Build a tightly constrained prompt for one-line investment insight generation.

    The prompt enforces:
    - exactly one sentence
    - <=150 characters
    - no markdown/labels/bullets
    - no hallucination beyond provided feature JSON
    """
    if not isinstance(building_features, dict):
        building_features = {}

    selected_features = select_investment_prompt_features(building_features)
    serialized_features = json.dumps(
        selected_features, ensure_ascii=True, separators=(",", ":")
    )

    # The instruction stack is explicit and repetitive by design to reduce drift.
    # This improves consistency for short-form, production-facing outputs.
    return (
        "You are writing a business investment insight for a water-reuse building opportunity.\n"
        "Rules (must follow):\n"
        "1) Output exactly one sentence.\n"
        "2) Keep output under 150 characters.\n"
        "3) Plain text only. No markdown, bullets, labels, prefixes, or line breaks.\n"
        "4) Use only the provided fields. If data is missing, do not infer or hallucinate it.\n"
        "5) Emphasize business value, ROI/payback, viability, and downside risk when present.\n"
        f"BUILDING_FEATURES_JSON={serialized_features}\n"
        "Return only the sentence."
    )
