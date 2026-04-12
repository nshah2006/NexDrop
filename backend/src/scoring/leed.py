"""LEED certification helpers for consistent building-level labels."""

from __future__ import annotations

from typing import Any, Optional

LEED_NOT_CERTIFIED = "Not Certified"
LEED_CERTIFIED = "Certified"
LEED_SILVER = "Silver"
LEED_GOLD = "Gold"
LEED_PLATINUM = "Platinum"

LEED_LEVELS = (
    LEED_NOT_CERTIFIED,
    LEED_CERTIFIED,
    LEED_SILVER,
    LEED_GOLD,
    LEED_PLATINUM,
)

_LEVEL_ALIASES = {
    "not certified": LEED_NOT_CERTIFIED,
    "uncertified": LEED_NOT_CERTIFIED,
    "none": LEED_NOT_CERTIFIED,
    "na": LEED_NOT_CERTIFIED,
    "n a": LEED_NOT_CERTIFIED,
    "n/a": LEED_NOT_CERTIFIED,
    "certified": LEED_CERTIFIED,
    "leed certified": LEED_CERTIFIED,
    "silver": LEED_SILVER,
    "leed silver": LEED_SILVER,
    "gold": LEED_GOLD,
    "leed gold": LEED_GOLD,
    "platinum": LEED_PLATINUM,
    "leed platinum": LEED_PLATINUM,
}

_BUILDING_TYPE_BASE_POINTS = (
    ("data center", 66.0),
    ("office", 61.0),
    ("mixed", 59.0),
    ("hospital", 63.0),
    ("health", 62.0),
    ("research", 62.0),
    ("laboratory", 62.0),
    ("education", 58.0),
    ("university", 58.0),
    ("school", 58.0),
    ("retail", 54.0),
    ("commercial", 54.0),
    ("manufacturing", 44.0),
    ("factory", 44.0),
    ("industrial", 44.0),
    ("logistics", 40.0),
    ("storage", 40.0),
    ("warehouse", 40.0),
)


def _normalize_text(value: Any) -> Optional[str]:
    if value is None:
        return None
    text = str(value).strip().lower()
    if not text:
        return None
    text = text.replace("_", " ").replace("-", " ")
    return " ".join(text.split())


def _safe_float(value: Any) -> Optional[float]:
    if value is None:
        return None
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        numeric = float(value)
        return numeric if numeric == numeric else None

    text = str(value).strip()
    if not text:
        return None

    try:
        numeric = float(text)
    except ValueError:
        return None

    return numeric if numeric == numeric else None


def normalize_leed_level(value: Any) -> Optional[str]:
    """Normalize free-form LEED labels to canonical level names."""
    normalized = _normalize_text(value)
    if normalized is None:
        return None

    if normalized in _LEVEL_ALIASES:
        return _LEVEL_ALIASES[normalized]

    if "not certified" in normalized or "uncertified" in normalized:
        return LEED_NOT_CERTIFIED
    if "platinum" in normalized:
        return LEED_PLATINUM
    if "gold" in normalized:
        return LEED_GOLD
    if "silver" in normalized:
        return LEED_SILVER
    if "certified" in normalized:
        return LEED_CERTIFIED
    return None


def leed_level_from_points(points: Any) -> str:
    """Map LEED points to rubric levels.

    Thresholds:
    - 40-49: Certified
    - 50-59: Silver
    - 60-79: Gold
    - 80+: Platinum
    """
    numeric = _safe_float(points)
    if numeric is None:
        return LEED_NOT_CERTIFIED

    if 0.0 <= numeric <= 1.0:
        numeric *= 100.0

    if numeric >= 80.0:
        return LEED_PLATINUM
    if numeric >= 60.0:
        return LEED_GOLD
    if numeric >= 50.0:
        return LEED_SILVER
    if numeric >= 40.0:
        return LEED_CERTIFIED
    return LEED_NOT_CERTIFIED


def _base_points_for_building_type(building_type: Optional[str]) -> float:
    if not building_type:
        return 34.0

    normalized = _normalize_text(building_type)
    if normalized is None:
        return 34.0

    for token, points in _BUILDING_TYPE_BASE_POINTS:
        if token in normalized:
            return points
    return 34.0


def _area_bonus(area_in_feet: Optional[float]) -> float:
    if area_in_feet is None:
        return 0.0

    if area_in_feet >= 1_000_000:
        return 12.0
    if area_in_feet >= 500_000:
        return 9.0
    if area_in_feet >= 250_000:
        return 6.0
    if area_in_feet >= 150_000:
        return 4.0
    if area_in_feet >= 100_000:
        return 2.0
    return 0.0


def _city_bonus(city: Optional[str]) -> float:
    normalized = _normalize_text(city)
    if normalized is None:
        return 0.0

    if normalized == "austin":
        return 2.5
    if normalized == "dallas":
        return 2.0
    if normalized in {"fort worth", "fortworth"}:
        return 1.5
    return 0.0


def _platinum_requirements_met(
    all_electric: Optional[bool],
    renewable_energy_pct: Optional[float],
    embodied_carbon_reduction: Optional[bool],
) -> bool:
    if all_electric is not True:
        return False
    if renewable_energy_pct is None or renewable_energy_pct < 100.0:
        return False
    if embodied_carbon_reduction is not True:
        return False
    return True


def _sustainability_bonus(
    net_zero_water_goal: Optional[bool],
    tax_credit_potential_30pct: Optional[bool],
    scarcity_score_index: Optional[float],
    all_electric: Optional[bool],
    renewable_energy_pct: Optional[float],
    embodied_carbon_reduction: Optional[bool],
) -> float:
    bonus = 0.0
    if net_zero_water_goal is True:
        bonus += 8.0
    if tax_credit_potential_30pct is True:
        bonus += 4.0
    if scarcity_score_index is not None and scarcity_score_index >= 0.75:
        bonus += 2.0
    if all_electric is True:
        bonus += 8.0
    if renewable_energy_pct is not None:
        if renewable_energy_pct >= 100.0:
            bonus += 6.0
        elif renewable_energy_pct >= 50.0:
            bonus += 3.0
    if embodied_carbon_reduction is True:
        bonus += 4.0
    return bonus


def infer_leed_points(
    building_type: Optional[str],
    city: Optional[str],
    area_in_feet: Optional[float],
    net_zero_water_goal: Optional[bool],
    tax_credit_potential_30pct: Optional[bool],
    scarcity_score_index: Optional[float],
    leed_flag: Optional[bool],
    all_electric: Optional[bool],
    renewable_energy_pct: Optional[float],
    embodied_carbon_reduction: Optional[bool],
) -> float:
    """Infer LEED points from available building context deterministically."""
    points = _base_points_for_building_type(building_type)
    points += _area_bonus(area_in_feet)
    points += _city_bonus(city)
    points += _sustainability_bonus(
        net_zero_water_goal=net_zero_water_goal,
        tax_credit_potential_30pct=tax_credit_potential_30pct,
        scarcity_score_index=scarcity_score_index,
        all_electric=all_electric,
        renewable_energy_pct=renewable_energy_pct,
        embodied_carbon_reduction=embodied_carbon_reduction,
    )

    if leed_flag is True:
        points = max(points, 44.0)
    if leed_flag is False:
        points = min(points, 39.0)

    return max(0.0, min(points, 100.0))


def classify_leed_level(
    building_type: Optional[str],
    city: Optional[str],
    area_in_feet: Optional[float],
    explicit_level: Any,
    explicit_points: Any,
    leed_flag: Optional[bool],
    net_zero_water_goal: Optional[bool],
    tax_credit_potential_30pct: Optional[bool],
    scarcity_score_index: Optional[float],
    all_electric: Optional[bool],
    renewable_energy_pct: Optional[float],
    embodied_carbon_reduction: Optional[bool],
) -> str:
    """Return a canonical LEED certification level for a building.

    Priority order:
    1) Explicit level text
    2) Explicit points
    3) Deterministic inference from building profile

    For inferred results only, Platinum is gated to v5-like requirements:
    all-electric + 100% renewable energy + embodied carbon reduction signal.
    """
    explicit = normalize_leed_level(explicit_level)
    if explicit is not None:
        return explicit

    if explicit_points is not None:
        points_level = leed_level_from_points(explicit_points)
        if leed_flag is False:
            return LEED_NOT_CERTIFIED
        if leed_flag is True and points_level == LEED_NOT_CERTIFIED:
            return LEED_CERTIFIED
        return points_level

    inferred_points = infer_leed_points(
        building_type=building_type,
        city=city,
        area_in_feet=area_in_feet,
        net_zero_water_goal=net_zero_water_goal,
        tax_credit_potential_30pct=tax_credit_potential_30pct,
        scarcity_score_index=scarcity_score_index,
        leed_flag=leed_flag,
        all_electric=all_electric,
        renewable_energy_pct=renewable_energy_pct,
        embodied_carbon_reduction=embodied_carbon_reduction,
    )
    inferred_level = leed_level_from_points(inferred_points)

    if inferred_level == LEED_PLATINUM and not _platinum_requirements_met(
        all_electric=all_electric,
        renewable_energy_pct=renewable_energy_pct,
        embodied_carbon_reduction=embodied_carbon_reduction,
    ):
        inferred_level = LEED_GOLD

    if leed_flag is True and inferred_level == LEED_NOT_CERTIFIED:
        return LEED_CERTIFIED
    if leed_flag is False:
        return LEED_NOT_CERTIFIED
    return inferred_level
