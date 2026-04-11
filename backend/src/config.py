"""Shared configuration for RainTwin enrichment pipelines."""

from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parents[1]
DATA_ROOT = REPO_ROOT / "data"
RAW_ROOT = DATA_ROOT / "raw"
PROCESSED_ROOT = DATA_ROOT / "processed"

FINANCIAL_RAW_DIR = RAW_ROOT / "financial"
REGULATORY_RAW_DIR = RAW_ROOT / "regulatory"
CORPORATE_RAW_DIR = RAW_ROOT / "corporate"

FINANCIAL_PROCESSED_DIR = PROCESSED_ROOT / "financial"
REGULATORY_PROCESSED_DIR = PROCESSED_ROOT / "regulatory"
CORPORATE_PROCESSED_DIR = PROCESSED_ROOT / "corporate"


def ensure_data_directories() -> None:
    """Create expected raw/processed directories for enrichment pipelines."""
    for directory in (
        FINANCIAL_RAW_DIR,
        REGULATORY_RAW_DIR,
        CORPORATE_RAW_DIR,
        FINANCIAL_PROCESSED_DIR,
        REGULATORY_PROCESSED_DIR,
        CORPORATE_PROCESSED_DIR,
    ):
        directory.mkdir(parents=True, exist_ok=True)
