"""Reusable Ollama client for concise building investment analysis."""

from __future__ import annotations

import logging
import re
from typing import Optional

import requests

from src.config_ollama import (
    get_ollama_base_url,
    get_ollama_model,
    get_ollama_timeout_seconds,
)
from src.services.investment_prompt import (
    build_investment_prompt,
    select_investment_prompt_features,
)

MAX_ANALYSIS_CHARS = 150
FALLBACK_INVESTMENT_ANALYSIS = (
    "Viable reuse candidate; review savings, payback, and policy support for investment fit."
)

_MARKDOWN_PREFIX_RE = re.compile(r"^\s*(?:[-*•]+|\d+[.)])\s*")
_LABEL_PREFIX_RE = re.compile(r"^\s*(?:summary|analysis|insight|recommendation)\s*:\s*", re.IGNORECASE)
_NUMBER_TOKEN_RE = re.compile(r"\b\d+(?:\.\d+)?\b")
_EDGE_TRIM_CHARS = " \t\r\n\"'`*_#|~()[]{}<>-:;,"


def _clean_text(value: str) -> str:
    """Normalize whitespace, remove line breaks, and cap output length."""
    cleaned = " ".join(value.replace("\n", " ").replace("\r", " ").split())
    return cleaned[:MAX_ANALYSIS_CHARS].strip()


def _sanitize_sentence(raw_text: str, allowed_numbers: set[str]) -> str:
    """Enforce one-line plain text output constraints for deployment safety."""
    cleaned = _clean_text(raw_text)
    if not cleaned:
        return ""

    # Strip wrappers first so label/bullet regexes can match cleanly.
    cleaned = cleaned.strip(_EDGE_TRIM_CHARS)

    # Remove obvious markdown/list/label artifacts often emitted by LLMs.
    cleaned = _MARKDOWN_PREFIX_RE.sub("", cleaned)
    cleaned = _LABEL_PREFIX_RE.sub("", cleaned)

    # Strip wrapping punctuation once more after prefix cleanup.
    cleaned = cleaned.strip(_EDGE_TRIM_CHARS)

    # Remove markdown control characters commonly used for emphasis or code.
    cleaned = cleaned.replace("**", "").replace("__", "").replace("`", "")

    # Prevent unsupported numeric hallucinations by dropping numbers
    # not present in the supplied feature payload.
    def _replace_number(match: re.Match[str]) -> str:
        token = match.group(0)
        return token if token in allowed_numbers else ""

    cleaned = _NUMBER_TOKEN_RE.sub(_replace_number, cleaned)
    cleaned = _clean_text(cleaned).strip(_EDGE_TRIM_CHARS)
    return _clean_text(cleaned)


def _allowed_number_tokens(feature_payload: dict) -> set[str]:
    """Build an allow-list of numeric tokens from prompt-selected features."""
    tokens: set[str] = set()
    if not isinstance(feature_payload, dict):
        return tokens

    for value in feature_payload.values():
        if isinstance(value, bool) or value is None:
            continue
        if isinstance(value, int):
            tokens.add(str(value))
            continue
        if isinstance(value, float):
            tokens.add(f"{value:g}")
            tokens.add(f"{round(value, 2):g}")
            if float(value).is_integer():
                tokens.add(str(int(value)))

    return tokens


def check_ollama_connectivity() -> tuple[bool, str]:
    """
    Verify Ollama is reachable and the configured model is available.

    Returns:
        (True, message) when healthy and model is found.
        (False, reason) otherwise.
    """
    base_url = get_ollama_base_url().rstrip("/")
    endpoint = f"{base_url}/api/tags"
    timeout_seconds = get_ollama_timeout_seconds()
    target_model = get_ollama_model()

    try:
        response = requests.get(endpoint, timeout=timeout_seconds)
        response.raise_for_status()
        payload = response.json()
    except requests.RequestException as exc:
        message = f"Ollama connectivity check failed at {endpoint}: {exc}"
        logging.error(message)
        return False, message
    except ValueError as exc:
        message = f"Ollama health response JSON parsing failed: {exc}"
        logging.error(message)
        return False, message

    models = payload.get("models") or []
    model_names = [
        model.get("name")
        for model in models
        if isinstance(model, dict) and isinstance(model.get("name"), str)
    ]
    if target_model not in model_names:
        message = (
            f"Ollama reachable, but model '{target_model}' is not available. "
            f"Available models: {', '.join(model_names) if model_names else '<none>'}"
        )
        logging.error(message)
        return False, message

    return True, f"Ollama reachable and model '{target_model}' is available."


def generate_investment_analysis(building_features: dict) -> Optional[str]:
    """
    Generate a concise investment analysis sentence via Ollama.

    Returns a single-line string (<=150 chars) on success, otherwise None.
    """
    if not isinstance(building_features, dict):
        logging.error(
            "Ollama analysis skipped: building_features must be dict, got %s",
            type(building_features).__name__,
        )
        return None

    selected_features = select_investment_prompt_features(building_features)
    if not selected_features:
        logging.warning(
            "Ollama analysis fallback: no supported building features were provided."
        )
        return FALLBACK_INVESTMENT_ANALYSIS

    base_url = get_ollama_base_url().rstrip("/")
    endpoint = f"{base_url}/api/generate"
    payload = {
        "model": get_ollama_model(),
        "prompt": build_investment_prompt(building_features),
        "stream": False,
    }

    try:
        response = requests.post(
            endpoint,
            json=payload,
            timeout=get_ollama_timeout_seconds(),
        )
        response.raise_for_status()
        response_json = response.json()
    except requests.RequestException as exc:
        logging.error("Ollama request failed at %s: %s", endpoint, exc)
        return None
    except ValueError as exc:
        logging.error("Ollama response JSON parsing failed: %s", exc)
        return None

    raw_text = response_json.get("response")
    if not isinstance(raw_text, str) or not raw_text.strip():
        logging.warning(
            "Ollama returned empty analysis; using fallback. Payload keys: %s",
            sorted(response_json.keys()),
        )
        return FALLBACK_INVESTMENT_ANALYSIS

    allowed_numbers = _allowed_number_tokens(selected_features)
    sanitized = _sanitize_sentence(raw_text, allowed_numbers)
    if not sanitized:
        logging.warning("Ollama analysis sanitized to empty text; using fallback.")
        return FALLBACK_INVESTMENT_ANALYSIS
    return sanitized[:MAX_ANALYSIS_CHARS]
