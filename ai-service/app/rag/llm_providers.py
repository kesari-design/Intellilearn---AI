from __future__ import annotations
from dataclasses import dataclass
import ipaddress
import logging
import re
import socket
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse
import httpx
from app.config import settings

logger = logging.getLogger(__name__)

_MODEL_ID_PATTERN = re.compile(r"^[A-Za-z0-9._-]+$")
_SECRET_ECHO_PATTERN = re.compile(r"(AIza[0-9A-Za-z_-]{10,}|sk-[0-9A-Za-z_-]{10,}|gsk_[0-9A-Za-z_-]{10,})")

_shared_http_client = httpx.Client(
    timeout=httpx.Timeout(45.0, connect=10.0),
    follow_redirects=False,
    limits=httpx.Limits(max_connections=40, max_keepalive_connections=20),
    headers={"User-Agent": "IntelliLearnAI/1.0"},
)

SUPPORTED_PROVIDERS = ("GEMINI", "OPENAI", "GROQ", "ANTHROPIC", "CUSTOM")

CGNAT_NETWORK = ipaddress.ip_network("100.64.0.0/10")

PROVIDER_REGISTRY: Dict[str, Dict[str, Any]] = {
    "GEMINI": {
        "id": "GEMINI",
        "label": "Google Gemini",
        "defaultModel": settings.gemini_model,
        "suggestedModels": [
            "gemini-3.1-flash-lite",
            "gemini-2.5-flash",
            "gemini-2.5-pro",
        ],
        "baseUrl": "https://generativelanguage.googleapis.com/v1beta",
        "requiresBaseUrl": False,
        "docsUrl": "https://aistudio.google.com/app/apikey",
        "keyPrefixHint": "AIza",
    },
    "OPENAI": {
        "id": "OPENAI",
        "label": "OpenAI",
        "defaultModel": "gpt-6-luna",
        "suggestedModels": [
            "gpt-6-luna",
            "gpt-6.2-sol",
            "gpt-6.3-astra",
        ],
        "baseUrl": "https://api.openai.com/v1",
        "requiresBaseUrl": False,
        "docsUrl": "https://platform.openai.com/api-keys",
        "keyPrefixHint": "sk-",
    },
    "GROQ": {
        "id": "GROQ",
        "label": "Groq",
        "defaultModel": "openai/gpt-oss-120b",
        "suggestedModels": [
            "openai/gpt-oss-120b",
            "openai/gpt-oss-20b",
            "qwen/qwen3.8-27b",
        ],
        "baseUrl": "https://api.groq.com/openai/v1",
        "requiresBaseUrl": False,
        "docsUrl": "https://console.groq.com/keys",
        "keyPrefixHint": "gsk_",
    },
    "ANTHROPIC": {
        "id": "ANTHROPIC",
        "label": "Anthropic Claude",
        "defaultModel": "claude-sonnet-5-6",
        "suggestedModels": [
            "claude-sonnet-5-6",
            "claude-haiku-5-5",
            "claude-opus-5-6",
        ],
        "baseUrl": "https://api.anthropic.com/v1",
        "requiresBaseUrl": False,
        "docsUrl": "https://console.anthropic.com/settings/keys",
        "keyPrefixHint": "sk-ant-",
    },
    "CUSTOM": {
        "id": "CUSTOM",
        "label": "Custom OpenAI-Compatible API",
        "defaultModel": "",
        "suggestedModels": [],
        "baseUrl": "",
        "requiresBaseUrl": True,
        "docsUrl": "",
        "keyPrefixHint": "",
    },
}

_BLOCKED_HOSTNAMES = {
    "localhost",
    "localhost.localdomain",
    "metadata.google.internal",
    "metadata",
}


class ProviderAuthError(RuntimeError):
    """Raised when an upstream LLM provider rejects the student's API key."""


class ProviderRequestError(RuntimeError):
    """Raised when an upstream LLM provider returns a non-2xx or blocked response."""

    def __init__(self, provider: str, model: str, status_code: Optional[int], reason: str = ""):
        self.provider = provider
        self.model = model
        self.status_code = status_code
        self.reason = reason
        detail = f"{provider} ({model}) HTTP {status_code}: {reason}" if status_code else f"{provider} ({model}): {reason}"
        super().__init__(detail)


class UnsafeBaseUrlError(ValueError):
    """Raised when a custom Base URL fails SSRF safety checks."""


def _sanitize_error_text(text: str) -> str:
    cleaned = _SECRET_ECHO_PATTERN.sub("[REDACTED]", (text or "").strip())
    return " ".join(cleaned.split())[:220]


def _extract_provider_error_reason(resp: httpx.Response) -> str:
    try:
        payload = resp.json()
        if isinstance(payload, dict):
            err = payload.get("error")
            if isinstance(err, dict):
                parts = [str(err.get("status") or ""), str(err.get("message") or "")]
                return _sanitize_error_text(" - ".join(p for p in parts if p))
            if isinstance(err, str):
                return _sanitize_error_text(err)
            msg = payload.get("message")
            if msg:
                return _sanitize_error_text(str(msg))
    except Exception:
        pass
    return _sanitize_error_text(resp.text or "")


def describe_llm_error(exc: Exception, config: Optional[ProviderConfig] = None) -> str:
    """Logs sanitized provider failure metadata and returns an actionable user message."""
    prov = config.normalized_provider() if config else "AI"
    model = config.effective_model() if config else ""
    status_code: Optional[int] = None
    reason = ""
    if isinstance(exc, ProviderRequestError):
        prov = exc.provider or prov
        model = exc.model or model
        status_code = exc.status_code
        reason = exc.reason
    elif isinstance(exc, httpx.HTTPStatusError):
        status_code = exc.response.status_code
        reason = _extract_provider_error_reason(exc.response)
    else:
        reason = _sanitize_error_text(str(exc))

    logger.warning(
        "LLM request failed: provider=%s model=%s type=%s status=%s reason=%s",
        prov,
        model or "default",
        type(exc).__name__,
        status_code,
        reason,
    )

    low = reason.lower()
    model_label = model or "default"
    if isinstance(exc, httpx.TimeoutException) or "timeout" in low or "deadline" in low:
        return (
            f"The AI language model timed out while generating a response ({prov} / {model_label}). "
            "Please try again."
        )
    if status_code == 429 or "resource_exhausted" in low or "quota" in low or "rate limit" in low:
        return (
            f"The AI provider rate limit or quota was exceeded for {prov} ({model_label}). "
            "Please wait a moment and try again, or switch models in Settings."
        )
    if (
        status_code == 404
        or "not found" in low
        or "not supported" in low
        or "model_not_found" in low
        or "decommissioned" in low
    ):
        return (
            f"The selected AI model '{model_label}' on {prov} is unavailable or unsupported for your API key. "
            "Open Settings and select an active model (e.g., gemini-3.1-flash-lite)."
        )
    if status_code == 503 or "overloaded" in low or "unavailable" in low:
        return f"The AI provider ({prov}) is temporarily overloaded. Please try again in a few seconds."
    if "blocked" in low or "safety" in low:
        return f"{prov} ({model_label}) blocked this response due to safety filters. Try rephrasing your question."
    if status_code == 400 or "invalid_argument" in low:
        return (
            f"{prov} ({model_label}) rejected this request (HTTP 400). "
            "Verify your selected model name in Settings or try rephrasing your question."
        )

    tag = f"HTTP {status_code}" if status_code else type(exc).__name__
    return (
        f"The AI language model could not complete this request right now ({prov} / {model_label}, {tag}). "
        "Please verify your API key, selected model, and network connectivity, then try again."
    )


_DEPRECATED_MODELS: Dict[str, Dict[str, str]] = {
    "GROQ": {
        "llama-3.3-70b-versatile": "openai/gpt-oss-120b",
        "llama-3.1-8b-instant": "openai/gpt-oss-20b",
        "mixtral-8x7b-32768": "openai/gpt-oss-20b",
    },
    "ANTHROPIC": {
        "claude-3-5-sonnet-latest": "claude-sonnet-5-6",
        "claude-3-5-sonnet-20241022": "claude-sonnet-5-6",
        "claude-3-5-sonnet-20240620": "claude-sonnet-5-6",
        "claude-3-5-haiku-latest": "claude-haiku-5-5",
        "claude-3-5-haiku-20241022": "claude-haiku-5-5",
    },
    "OPENAI": {
        "gpt-4o-mini": "gpt-6-luna",
        "gpt-4.1-mini": "gpt-6-luna",
        "gpt-4o": "gpt-6.2-sol",
        "gpt-4.1": "gpt-6.2-sol",
    },
}


def _supports_temperature(provider: str, model_name: str) -> bool:
    low = (model_name or "").strip().lower()
    if provider == "OPENAI" and low.startswith(("gpt-6", "o1", "o3", "o4")):
        return False
    if provider == "ANTHROPIC" and low.startswith("claude-") and not low.startswith(("claude-3", "claude-2")):
        return False
    return True


def _extract_available_model_ids(provider: str, resp: httpx.Response) -> List[str]:
    try:
        payload = resp.json()
    except Exception:
        return []
    if not isinstance(payload, dict):
        return []
    if provider == "GEMINI":
        items = payload.get("models") or []
        return [
            str(m.get("name", "")).removeprefix("models/").strip()
            for m in items
            if isinstance(m, dict) and m.get("name")
        ]
    items = payload.get("data") or []
    return [
        str(m.get("id", "")).strip()
        for m in items
        if isinstance(m, dict) and m.get("id")
    ]


@dataclass(frozen=True)
class ProviderConfig:
    provider: str = "GEMINI"
    api_key: str = ""
    model: str = ""
    base_url: str = ""

    def normalized_provider(self) -> str:
        raw = (self.provider or "GEMINI").strip().upper()
        return raw if raw in SUPPORTED_PROVIDERS else "GEMINI"

    def effective_model(self) -> str:
        prov = self.normalized_provider()
        chosen = (self.model or "").strip()
        if chosen:
            remap = _DEPRECATED_MODELS.get(prov) or {}
            if chosen in remap:
                replacement = remap[chosen]
                logger.info("Remapping deprecated %s model '%s' -> '%s'", prov, chosen, replacement)
                return replacement
            return chosen
        return str(PROVIDER_REGISTRY[prov]["defaultModel"])

    def effective_base_url(self) -> str:
        prov = self.normalized_provider()
        if prov == "CUSTOM":
            return validate_safe_base_url(self.base_url)
        return str(PROVIDER_REGISTRY[prov]["baseUrl"]).rstrip("/")


def detect_provider_from_key(api_key: str) -> Optional[str]:
    clean = (api_key or "").strip()
    if not clean:
        return None
    if clean.startswith("AIza"):
        return "GEMINI"
    if clean.startswith("sk-ant-"):
        return "ANTHROPIC"
    if clean.startswith("gsk_"):
        return "GROQ"
    if clean.startswith("sk-or-"):
        return "CUSTOM"
    if clean.startswith("sk-"):
        return "OPENAI"
    return None


def list_provider_metadata() -> List[Dict[str, Any]]:
    return [dict(PROVIDER_REGISTRY[key]) for key in SUPPORTED_PROVIDERS]


def _is_forbidden_ip(ip_obj: ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    if isinstance(ip_obj, ipaddress.IPv6Address) and ip_obj.ipv4_mapped is not None:
        ip_obj = ip_obj.ipv4_mapped
    if (
        ip_obj.is_private
        or ip_obj.is_loopback
        or ip_obj.is_link_local
        or ip_obj.is_multicast
        or ip_obj.is_reserved
        or ip_obj.is_unspecified
        or not ip_obj.is_global
    ):
        return True
    if isinstance(ip_obj, ipaddress.IPv4Address) and ip_obj in CGNAT_NETWORK:
        return True
    return False


def validate_safe_base_url(raw_url: str) -> str:
    """
    Strictly validates a custom OpenAI-compatible Base URL to prevent SSRF.
    - Requires HTTPS only (no http://, file://, ftp://, etc.)
    - Rejects embedded credentials and unsafe/internal hostnames
    - Resolves DNS and rejects private, loopback, link-local, metadata, CGNAT, and reserved IPs
    """
    cleaned = (raw_url or "").strip().rstrip("/")
    if not cleaned:
        raise UnsafeBaseUrlError("Base URL is required for Custom OpenAI-Compatible APIs.")
    if len(cleaned) > 512 or any(ch.isspace() for ch in cleaned):
        raise UnsafeBaseUrlError("Invalid Base URL format.")

    parsed = urlparse(cleaned)
    if parsed.scheme.lower() != "https":
        raise UnsafeBaseUrlError("Custom Base URL must use HTTPS (https://).")
    if parsed.username or parsed.password:
        raise UnsafeBaseUrlError("Custom Base URL must not contain embedded credentials.")
    if parsed.query or parsed.fragment:
        raise UnsafeBaseUrlError("Custom Base URL must not include query parameters or fragments.")

    host = (parsed.hostname or "").strip().lower()
    if not host:
        raise UnsafeBaseUrlError("Custom Base URL must include a valid domain name.")
    if host in _BLOCKED_HOSTNAMES or host.endswith(".local") or host.endswith(".internal"):
        raise UnsafeBaseUrlError("Internal or local hostnames are not permitted.")

    # Reject literal forbidden IP addresses immediately
    try:
        literal_ip = ipaddress.ip_address(host)
        if _is_forbidden_ip(literal_ip):
            raise UnsafeBaseUrlError("Private, loopback, or reserved IP addresses are not permitted.")
        return cleaned
    except ValueError:
        pass

    try:
        addr_info = socket.getaddrinfo(host, parsed.port or 443, type=socket.SOCK_STREAM)
    except socket.gaierror as exc:
        raise UnsafeBaseUrlError("Could not resolve the custom Base URL hostname.") from exc

    if not addr_info:
        raise UnsafeBaseUrlError("Custom Base URL did not resolve to any valid IP address.")

    for entry in addr_info:
        ip_str = entry[4][0]
        try:
            ip_obj = ipaddress.ip_address(ip_str)
        except ValueError as exc:
            raise UnsafeBaseUrlError("Custom Base URL resolved to an invalid IP address.") from exc
        if _is_forbidden_ip(ip_obj):
            raise UnsafeBaseUrlError("Custom Base URL must resolve to a public internet address.")

    return cleaned


def resolve_provider_config(
    provider: Optional[str] = None,
    api_key: Optional[str] = None,
    model: Optional[str] = None,
    base_url: Optional[str] = None,
) -> ProviderConfig:
    clean_key = (api_key or "").strip()
    clean_provider = (provider or "").strip().upper()
    if not clean_provider:
        detected = detect_provider_from_key(clean_key) if clean_key else None
        clean_provider = detected or "GEMINI"
    if clean_provider not in SUPPORTED_PROVIDERS:
        clean_provider = "GEMINI"

    if not clean_key and clean_provider == "GEMINI" and settings.has_valid_gemini_key():
        clean_key = settings.gemini_api_key.strip()

    return ProviderConfig(
        provider=clean_provider,
        api_key=clean_key,
        model=(model or "").strip(),
        base_url=(base_url or "").strip(),
    )


def has_effective_key(config: Optional[ProviderConfig]) -> bool:
    if config is None:
        return settings.has_valid_gemini_key()
    return bool((config.api_key or "").strip())


def is_api_key_auth_error(exc: Exception) -> bool:
    if isinstance(exc, ProviderAuthError):
        return True
    msg = str(exc).lower()
    return (
        "api_key_invalid" in msg
        or "api key not valid" in msg
        or "invalid api key" in msg
        or "invalid_api_key" in msg
        or "incorrect api key" in msg
        or "authentication_error" in msg
        or "unauthenticated" in msg
        or "permission_denied" in msg
        or "ai_key_invalid" in msg
    )


def _format_chat_completions_url(base_url: str) -> str:
    clean = base_url.rstrip("/")
    if clean.endswith("/chat/completions"):
        return clean
    return f"{clean}/chat/completions"


def _format_models_url(base_url: str) -> str:
    clean = base_url.rstrip("/")
    if clean.endswith("/chat/completions"):
        clean = clean[: -len("/chat/completions")]
    return f"{clean}/models"


def validate_provider_key(
    provider: str,
    api_key: str,
    model: str = "",
    base_url: str = "",
) -> Dict[str, Any]:
    clean_key = (api_key or "").strip()
    clean_provider = (provider or "").strip().upper()
    detected = detect_provider_from_key(clean_key)

    if clean_provider not in SUPPORTED_PROVIDERS:
        return {
            "valid": False,
            "code": "invalid",
            "detectedProvider": detected,
            "message": "Unsupported AI provider selected.",
        }

    if len(clean_key) < 10 or any(ch.isspace() for ch in clean_key):
        return {
            "valid": False,
            "code": "invalid",
            "detectedProvider": detected,
            "message": "API key format looks invalid. Paste the full key with no spaces.",
        }

    raw_model = (model or "").strip() or str(PROVIDER_REGISTRY[clean_provider]["defaultModel"])
    eff_model = (_DEPRECATED_MODELS.get(clean_provider) or {}).get(raw_model, raw_model)
    if clean_provider == "CUSTOM" and not eff_model:
        return {
            "valid": False,
            "code": "invalid",
            "detectedProvider": detected,
            "message": "Model name is required for Custom OpenAI-Compatible APIs.",
        }

    try:
        if clean_provider == "CUSTOM":
            safe_base = validate_safe_base_url(base_url)
        else:
            safe_base = str(PROVIDER_REGISTRY[clean_provider]["baseUrl"]).rstrip("/")
    except UnsafeBaseUrlError as exc:
        return {
            "valid": False,
            "code": "invalid",
            "detectedProvider": detected,
            "message": str(exc),
        }

    try:
        with httpx.Client(
            timeout=httpx.Timeout(12.0, connect=8.0),
            follow_redirects=False,
            headers={"User-Agent": "IntelliLearnAI/1.0"},
        ) as client:
            if clean_provider == "GEMINI":
                resp = client.get(
                    f"{safe_base}/models?pageSize=100",
                    headers={"x-goog-api-key": clean_key},
                )
            elif clean_provider == "ANTHROPIC":
                resp = client.get(
                    f"{safe_base}/models",
                    headers={
                        "x-api-key": clean_key,
                        "anthropic-version": "2023-06-01",
                    },
                )
            elif clean_provider == "CUSTOM":
                # Many OpenAI-compatible APIs (e.g., OpenRouter) expose GET /models publicly
                # without verifying the Bearer token, so always verify auth via /chat/completions.
                chat_url = _format_chat_completions_url(safe_base)
                resp = client.post(
                    chat_url,
                    headers={
                        "Authorization": f"Bearer {clean_key}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": eff_model,
                        "messages": [{"role": "user", "content": "ping"}],
                        "max_tokens": 5,
                    },
                )
            else:
                # OPENAI, GROQ (both enforce auth strictly on GET /models)
                models_url = _format_models_url(safe_base)
                resp = client.get(
                    models_url,
                    headers={"Authorization": f"Bearer {clean_key}"},
                )

        if 200 <= resp.status_code < 300:
            label = PROVIDER_REGISTRY[clean_provider]["label"]
            if clean_provider != "CUSTOM":
                available = _extract_available_model_ids(clean_provider, resp)
                normalized_eff = eff_model.removeprefix("models/").strip()
                if available and normalized_eff not in available:
                    sample = ", ".join(available[:3])
                    return {
                        "valid": False,
                        "code": "invalid",
                        "detectedProvider": detected,
                        "message": (
                            f"Your {label} key is valid, but model '{eff_model}' is not available on this account. "
                            f"Try one of: {sample}"
                        ),
                    }
            ok_msg = (
                f"{label} key validated successfully."
                if label.endswith("API")
                else f"{label} API key validated successfully."
            )
            return {
                "valid": True,
                "code": "ok",
                "detectedProvider": detected,
                "message": ok_msg,
            }
        if resp.status_code in (400, 401, 403):
            label = PROVIDER_REGISTRY[clean_provider]["label"]
            return {
                "valid": False,
                "code": "invalid",
                "detectedProvider": detected,
                "message": f"{label} rejected this API key. Please check your key and permissions.",
            }
        if 300 <= resp.status_code < 400:
            return {
                "valid": False,
                "code": "invalid",
                "detectedProvider": detected,
                "message": "Redirects are not allowed on API endpoints for security reasons.",
            }
        return {
            "valid": False,
            "code": "unreachable",
            "detectedProvider": detected,
            "message": "The AI provider validation endpoint is temporarily unavailable. Please try again.",
        }
    except httpx.TimeoutException:
        return {
            "valid": False,
            "code": "unreachable",
            "detectedProvider": detected,
            "message": "Validation timed out while reaching the AI provider. Please try again.",
        }
    except Exception:
        return {
            "valid": False,
            "code": "unreachable",
            "detectedProvider": detected,
            "message": "Could not reach the AI provider to validate this key. Check the URL and network.",
        }


def invoke_llm(
    prompt: str,
    temperature: float = 0.2,
    provider_config: Optional[ProviderConfig] = None,
) -> str:
    cfg = provider_config or resolve_provider_config()
    prov = cfg.normalized_provider()
    key = (cfg.api_key or "").strip()
    if not key:
        raise ValueError("AI_KEY_REQUIRED")

    model_name = cfg.effective_model()
    client = _shared_http_client

    if prov == "GEMINI":
        clean_model = model_name.removeprefix("models/").strip()
        if not clean_model or not _MODEL_ID_PATTERN.match(clean_model):
            raise ProviderRequestError(prov, model_name, 400, "Invalid Gemini model identifier.")
        base_url = str(PROVIDER_REGISTRY["GEMINI"]["baseUrl"]).rstrip("/")
        resp = client.post(
            f"{base_url}/models/{clean_model}:generateContent",
            headers={
                "x-goog-api-key": key,
                "Content-Type": "application/json",
            },
            json={
                "contents": [{"role": "user", "parts": [{"text": prompt}]}],
                "generationConfig": {"temperature": temperature},
            },
        )
        if resp.status_code in (401, 403):
            raise ProviderAuthError("AI_KEY_INVALID: Google Gemini rejected the API key.")
        if resp.status_code >= 400:
            reason = _extract_provider_error_reason(resp)
            if resp.status_code == 400 and (
                "api_key_invalid" in reason.lower() or "api key not valid" in reason.lower()
            ):
                raise ProviderAuthError("AI_KEY_INVALID: Google Gemini rejected the API key.")
            raise ProviderRequestError(prov, clean_model, resp.status_code, reason)
        data = resp.json()
        candidates = data.get("candidates") or []
        if not candidates:
            feedback = data.get("promptFeedback") or {}
            block_reason = str(feedback.get("blockReason") or "empty response")
            raise ProviderRequestError(prov, clean_model, None, f"blocked: {block_reason}")
        first = candidates[0] if isinstance(candidates[0], dict) else {}
        content_obj = first.get("content") or {}
        parts = content_obj.get("parts") or []
        texts = [
            str(p.get("text", ""))
            for p in parts
            if isinstance(p, dict) and not p.get("thought") and p.get("text")
        ]
        joined = "".join(texts).strip()
        if not joined:
            finish_reason = str(first.get("finishReason") or "empty response")
            raise ProviderRequestError(prov, clean_model, None, f"empty: {finish_reason}")
        return joined

    # Re-validate custom Base URL right before making outbound calls (mitigates DNS rebinding)
    base_url = cfg.effective_base_url()

    if prov == "ANTHROPIC":
        payload: Dict[str, Any] = {
            "model": model_name,
            "max_tokens": 2048,
            "messages": [{"role": "user", "content": prompt}],
        }
        if _supports_temperature(prov, model_name):
            payload["temperature"] = temperature
        resp = client.post(
            f"{base_url}/messages",
            headers={
                "x-api-key": key,
                "anthropic-version": "2023-06-01",
                "Content-Type": "application/json",
            },
            json=payload,
        )
        if resp.status_code in (401, 403):
            raise ProviderAuthError("AI_KEY_INVALID: Anthropic rejected the API key.")
        if resp.status_code >= 400:
            raise ProviderRequestError(prov, model_name, resp.status_code, _extract_provider_error_reason(resp))
        data = resp.json()
        blocks = data.get("content") or []
        parts = [
            str(b.get("text", ""))
            for b in blocks
            if isinstance(b, dict) and b.get("type") == "text"
        ]
        return "".join(parts).strip()

    # OPENAI, GROQ, CUSTOM (OpenAI-compatible)
    chat_url = _format_chat_completions_url(base_url)
    payload = {
        "model": model_name,
        "messages": [{"role": "user", "content": prompt}],
    }
    if _supports_temperature(prov, model_name):
        payload["temperature"] = temperature
    resp = client.post(
        chat_url,
        headers={
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
        },
        json=payload,
    )
    if resp.status_code in (401, 403):
        raise ProviderAuthError(f"AI_KEY_INVALID: {prov} rejected the API key.")
    if resp.status_code >= 400:
        raise ProviderRequestError(prov, model_name, resp.status_code, _extract_provider_error_reason(resp))
    data = resp.json()
    choices = data.get("choices") or []
    if not choices:
        raise ProviderRequestError(prov, model_name, None, "AI provider returned an empty response.")
    message = choices[0].get("message") or {}
    content = message.get("content", "")
    return content if isinstance(content, str) else str(content)
