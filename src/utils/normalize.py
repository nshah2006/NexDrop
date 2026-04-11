"""Normalization helpers for enrichment datasets."""

from __future__ import annotations

import re
from typing import Any, Optional


def normalize_text(value: Any) -> str:
    """Normalize free-form text fields for matching and deduping."""
    if value is None:
        return ""
    return str(value).strip().lower()


def normalize_company_name(value: Any) -> str:
    """Normalize company names to improve cross-source joins."""
    text = normalize_text(value)
    text = re.sub(r"[^\w\s]", " ", text)
    tokens = text.split()

    legal_suffixes = {
        "inc",
        "incorporated",
        "corp",
        "corporation",
        "llc",
        "ltd",
        "plc",
        "co",
        "company",
    }
    while tokens and tokens[-1] in legal_suffixes:
        tokens.pop()
    return " ".join(tokens)


def normalize_city_name(value: Any) -> Optional[str]:
    """Map city variants to canonical names used across enrichment tables."""
    normalized = normalize_text(value)
    if not normalized:
        return None

    city_aliases = {
        "austin": "Austin",
        "austin, tx": "Austin",
        "city of austin": "Austin",
        "dallas": "Dallas",
        "dallas, tx": "Dallas",
        "city of dallas": "Dallas",
        "fort worth": "Fort Worth",
        "fortworth": "Fort Worth",
        "ft worth": "Fort Worth",
        "ft. worth": "Fort Worth",
        "fort worth, tx": "Fort Worth",
        "city of fort worth": "Fort Worth",
    }
    return city_aliases.get(normalized)


def normalize_rate_unit(value: Any) -> Optional[str]:
    """
    Normalize mixed utility-rate unit labels.

    Returns one of:
    - usd_per_kgal
    - usd_per_gal
    - usd_per_ccf
    - usd_per_m3
    - usd_per_mgal
    """
    raw = normalize_text(value)
    if not raw:
        return None

    compact = (
        raw.replace("$", "usd")
        .replace(" ", "")
        .replace("-", "_")
        .replace("/", "_per_")
        .replace("per", "_per_")
        .replace("__", "_")
    )

    aliases = {
        "usd_per_kgal": "usd_per_kgal",
        "usd_per_1000gal": "usd_per_kgal",
        "usd_per_1000gallon": "usd_per_kgal",
        "usd_per_1000gallons": "usd_per_kgal",
        "dollars_per_1000gal": "usd_per_kgal",
        "usd_per_gal": "usd_per_gal",
        "dollars_per_gal": "usd_per_gal",
        "usd_per_ccf": "usd_per_ccf",
        "usd_per_hcf": "usd_per_ccf",
        "dollars_per_ccf": "usd_per_ccf",
        "dollars_per_hcf": "usd_per_ccf",
        "usd_per_m3": "usd_per_m3",
        "usd_per_m^3": "usd_per_m3",
        "usd_per_cubicmeter": "usd_per_m3",
        "usd_per_mgal": "usd_per_mgal",
        "usd_per_milliongal": "usd_per_mgal",
    }

    # Direct lookup first.
    if compact in aliases:
        return aliases[compact]

    # Fallback patterns for slight formatting differences.
    if "1000" in compact and "gal" in compact:
        return "usd_per_kgal"
    if compact.endswith("usd_per_gal") or "_gal" in compact and "1000" not in compact:
        return "usd_per_gal"
    if "ccf" in compact or "hcf" in compact:
        return "usd_per_ccf"
    if "m3" in compact or "cubicmeter" in compact:
        return "usd_per_m3"
    if "mgal" in compact or "milliongal" in compact:
        return "usd_per_mgal"

    return None


def normalize_state_name(value: Any) -> Optional[str]:
    """Normalize state names and abbreviations to canonical form."""
    normalized = normalize_text(value)
    if not normalized:
        return None

    state_aliases = {
        "tx": "Texas",
        "tex": "Texas",
        "texas": "Texas",
        "state of texas": "Texas",
    }
    return state_aliases.get(normalized)


def to_float(value: Any, default: Optional[float] = None) -> Optional[float]:
    """Convert value to float with safe fallback."""
    if value in (None, "", "NA", "N/A"):
        return default
    try:
        return float(value)
    except (TypeError, ValueError):
        return default


def to_bool(value: Any, default: bool = False) -> bool:
    """Convert mixed truthy/falsy values into bool."""
    if isinstance(value, bool):
        return value
    if value is None:
        return default
    normalized = normalize_text(value)
    if normalized in {"1", "true", "yes", "y"}:
        return True
    if normalized in {"0", "false", "no", "n"}:
        return False
    return default
