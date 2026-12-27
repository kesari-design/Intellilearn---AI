import hashlib
import logging
from typing import Dict, Optional
from langchain_core.embeddings import Embeddings
from app.config import settings

logger = logging.getLogger(__name__)

_hf_cache: Optional[Embeddings] = None
_hf_unavailable: bool = False
_gemini_cache: Dict[str, Embeddings] = {}


def _get_gemini_embeddings(effective_key: str) -> Embeddings:
    digest = hashlib.sha256(effective_key.encode("utf-8")).hexdigest()
    cached = _gemini_cache.get(digest)
    if cached is not None:
        return cached
    from langchain_google_genai import GoogleGenerativeAIEmbeddings
    # Keep cache bounded
    if len(_gemini_cache) > 64:
        _gemini_cache.clear()
    model = GoogleGenerativeAIEmbeddings(
        model=settings.gemini_embedding_model,
        google_api_key=effective_key,
    )
    _gemini_cache[digest] = model
    return model


def get_embedding_model(api_key: Optional[str] = None) -> Embeddings:
    """
    Loads the configured multilingual embedding model.
    - Supports cross-lingual English / Telugu semantic similarity search.
    - In "auto" mode, prefers Hugging Face sentence-transformers and falls back
      cleanly to Gemini multilingual embeddings (models/gemini-embedding-001)
      if local torch/sklearn DLLs are blocked by OS Application Control policies.
    - Remembers when local HuggingFaceEmbeddings is unavailable so subsequent
      queries skip the failing import/exception overhead.
    """
    global _hf_cache, _hf_unavailable
    provider = (settings.embedding_provider or "auto").strip().lower()
    effective_key = (api_key or "").strip() or (
        settings.gemini_api_key if settings.has_valid_gemini_key() else ""
    )

    if provider == "gemini":
        if not effective_key:
            raise ValueError("A valid Gemini API key is required for Gemini embeddings.")
        return _get_gemini_embeddings(effective_key)

    if _hf_cache is not None:
        return _hf_cache

    if _hf_unavailable and provider != "huggingface":
        if not effective_key:
            raise ValueError("Local embeddings unavailable and no Gemini API key provided.")
        return _get_gemini_embeddings(effective_key)

    try:
        from langchain_community.embeddings import HuggingFaceEmbeddings
        _hf_cache = HuggingFaceEmbeddings(
            model_name=settings.embedding_model,
            encode_kwargs={"normalize_embeddings": True},
        )
        return _hf_cache
    except Exception as exc:
        if provider == "huggingface" or not effective_key:
            raise
        _hf_unavailable = True
        logger.warning(
            "Local HuggingFaceEmbeddings unavailable (%s); caching fallback to Gemini embeddings (%s).",
            exc,
            settings.gemini_embedding_model,
        )
        return _get_gemini_embeddings(effective_key)
