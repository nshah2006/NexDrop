"""Environment-backed configuration for Ollama service access."""

from __future__ import annotations

import os

DEFAULT_OLLAMA_BASE_URL = "http://localhost:11434"
DEFAULT_OLLAMA_MODEL = "qwen2.5:7b"
DEFAULT_OLLAMA_TIMEOUT_SECONDS = 60


def get_ollama_base_url() -> str:
    """Return Ollama base URL from env with sane default."""
    value = os.getenv("OLLAMA_BASE_URL", DEFAULT_OLLAMA_BASE_URL).strip()
    return value or DEFAULT_OLLAMA_BASE_URL


def get_ollama_model() -> str:
    """Return Ollama model from env with sane default."""
    value = os.getenv("OLLAMA_MODEL", DEFAULT_OLLAMA_MODEL).strip()
    return value or DEFAULT_OLLAMA_MODEL


def get_ollama_timeout_seconds() -> int:
    """Return request timeout in seconds from env with validation."""
    raw_value = os.getenv(
        "OLLAMA_TIMEOUT_SECONDS", str(DEFAULT_OLLAMA_TIMEOUT_SECONDS)
    ).strip()
    if not raw_value:
        return DEFAULT_OLLAMA_TIMEOUT_SECONDS

    try:
        parsed = int(raw_value)
    except ValueError:
        return DEFAULT_OLLAMA_TIMEOUT_SECONDS

    if parsed <= 0:
        return DEFAULT_OLLAMA_TIMEOUT_SECONDS
    return parsed
