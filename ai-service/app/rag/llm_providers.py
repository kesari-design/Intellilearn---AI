from dataclasses import dataclass
import hashlib
import ipaddress
import socket
import threading
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse
import httpx
from langchain_google_genai import ChatGoogleGenerativeAI
from app.config import settings

_llm_lock = threading.Lock()
_gemini_llm_cache: Dict[str, ChatGoogleGenerativeAI] = {}
_shared_http_client = httpx.Client(
    timeout=httpx.Timeout(60.0, connect=10.0),
    follow_redirects=False,
    limits=httpx.Limits(max_connections=40, max_keepalive_connections=20),
)


def _get_gemini_llm(api_key: str, model_name: str, temperature: float) -> ChatGoogleGenerativeAI:
    key_hash = hashlib.sha256(api_key.encode("utf-8")).hexdigest()
    cache_key = f"{key_hash}:{model_name}:{temperature}"
    with _llm_lock:
        cached = _gemini_llm_cache.get(cache_key)
        if cached is not None:
            return cached
        if len(_gemini_llm_cache) > 64:
            _gemini_llm_cache.clear()
        client = ChatGoogleGenerativeAI(
            model=model_name,
            google_api_key=api_key,
            temperature=temperature,
        )
        _gemini_llm_cache[cache_key] = client
        return client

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
        "defaultModel": "gpt-4o-mini",
        "suggestedModels": [
            "gpt-4o-mini",
            "gpt-4o",
            "gpt-4.1-mini",
        ],
        "baseUrl": "https://api.openai.com/v1",
        "requiresBaseUrl": False,
        "docsUrl": "https://platform.openai.com/api-keys",
        "keyPrefixHint": "sk-",
    },
    "GROQ": {
        "id": "GROQ",
        "label": "Groq",
        "defaultModel": "llama-3.3-70b-versatile",
        "suggestedModels": [
            "llama-3.3-70b-versatile",
            "llama-3.1-8b-instant",
            "mixtral-8x7b-32768",
        ],
        "baseUrl": "https://api.groq.com/openai/v1",
        "requiresBaseUrl": False,
        "docsUrl": "https://console.groq.com/keys",
        "keyPrefixHint": "gsk_",
    },
    "ANTHROPIC": {
        "id": "ANTHROPIC",
        "label": "Anthropic Claude",
        "defaultModel": "claude-3-5-sonnet-latest",
        "suggestedModels": [
            "claude-3-5-haiku-latest",
            "claude-3-5-sonnet-latest",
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


class UnsafeBaseUrlError(ValueError):
    """Raised when a custom Base URL fails SSRF safety checks."""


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

    eff_model = (model or "").strip() or str(PROVIDER_REGISTRY[clean_provider]["defaultModel"])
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
        with httpx.Client(timeout=httpx.Timeout(12.0, connect=8.0), follow_redirects=False) as client:
            if clean_provider == "GEMINI":
                resp = client.get(
                    f"{safe_base}/models?pageSize=1",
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

    if prov == "GEMINI":
        llm = _get_gemini_llm(key, model_name, temperature)
        response = llm.invoke(prompt)
        return response.content if isinstance(response.content, str) else str(response.content)

    # Re-validate custom Base URL right before making outbound calls (mitigates DNS rebinding)
    base_url = cfg.effective_base_url()

    client = _shared_http_client
    if prov == "ANTHROPIC":
        resp = client.post(
            f"{base_url}/messages",
            headers={
                "x-api-key": key,
                "anthropic-version": "2023-06-01",
                "Content-Type": "application/json",
            },
            json={
                "model": model_name,
                "max_tokens": 2048,
                "temperature": temperature,
                "messages": [{"role": "user", "content": prompt}],
            },
        )
        if resp.status_code in (401, 403):
            raise ProviderAuthError("AI_KEY_INVALID: Anthropic rejected the API key.")
        resp.raise_for_status()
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
    resp = client.post(
        chat_url,
        headers={
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
        },
        json={
            "model": model_name,
            "temperature": temperature,
            "messages": [{"role": "user", "content": prompt}],
        },
    )
    if resp.status_code in (401, 403):
        raise ProviderAuthError(f"AI_KEY_INVALID: {prov} rejected the API key.")
    resp.raise_for_status()
    data = resp.json()
    choices = data.get("choices") or []
    if not choices:
        raise RuntimeError("AI provider returned an empty response.")
    message = choices[0].get("message") or {}
    content = message.get("content", "")
    return content if isinstance(content, str) else str(content)
