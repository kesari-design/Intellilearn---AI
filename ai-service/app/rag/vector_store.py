from collections import OrderedDict
import hashlib
import os
import shutil
import threading
from typing import Dict, List, Optional, Tuple
from langchain_community.vectorstores import FAISS
from langchain_core.documents import Document
from app.config import settings
from app.rag.embeddings import get_embedding_model
from app.rag.remote_storage import (
    delete_index_archive,
    download_index_archive,
    upload_index_archive,
)

_cache_lock = threading.Lock()
_faiss_store_cache: Dict[str, Tuple[float, FAISS]] = {}
_query_vector_cache: "OrderedDict[str, List[float]]" = OrderedDict()
_MAX_QUERY_CACHE = 256


def _index_path(document_id: str) -> str:
    os.makedirs(settings.faiss_index_dir, exist_ok=True)
    return os.path.join(settings.faiss_index_dir, f"doc_{document_id}")


def _invalidate_doc_cache(document_id: str) -> None:
    with _cache_lock:
        _faiss_store_cache.pop(str(document_id), None)


def _load_cached_store(document_id: str, embeddings) -> Optional[FAISS]:
    path = _index_path(str(document_id))
    faiss_file = os.path.join(path, "index.faiss")
    if not os.path.exists(faiss_file):
        # Lazily restore archived FAISS index from Supabase Storage after ephemeral container restarts
        if not download_index_archive(str(document_id), path) or not os.path.exists(faiss_file):
            _invalidate_doc_cache(document_id)
            return None
    mtime = os.path.getmtime(faiss_file)
    with _cache_lock:
        cached = _faiss_store_cache.get(str(document_id))
        if cached and cached[0] == mtime:
            return cached[1]
    store = FAISS.load_local(path, embeddings, allow_dangerous_deserialization=True)
    with _cache_lock:
        if len(_faiss_store_cache) > 64:
            _faiss_store_cache.clear()
        _faiss_store_cache[str(document_id)] = (mtime, store)
    return store


def _embed_query_cached(
    query: str,
    embeddings,
    cache_tag: str = "default",
) -> List[float]:
    key_material = f"{cache_tag}:{query.strip().lower()}"
    cache_key = hashlib.sha256(key_material.encode("utf-8")).hexdigest()
    with _cache_lock:
        vec = _query_vector_cache.get(cache_key)
        if vec is not None:
            _query_vector_cache.move_to_end(cache_key)
            return vec
    vec = embeddings.embed_query(query)
    with _cache_lock:
        _query_vector_cache[cache_key] = vec
        if len(_query_vector_cache) > _MAX_QUERY_CACHE:
            _query_vector_cache.popitem(last=False)
    return vec


def index_document_chunks(
    document_id: str,
    chunks: List[Document],
    api_key: Optional[str] = None,
) -> int:
    if not chunks:
        return 0
    embeddings = get_embedding_model(api_key=api_key)
    store = FAISS.from_documents(chunks, embeddings)
    path = _index_path(str(document_id))
    store.save_local(path)
    upload_index_archive(str(document_id), path)
    _invalidate_doc_cache(str(document_id))
    return len(chunks)


def delete_document_index(document_id: str) -> bool:
    _invalidate_doc_cache(document_id)
    delete_index_archive(str(document_id))
    path = _index_path(str(document_id))
    if os.path.exists(path):
        shutil.rmtree(path, ignore_errors=True)
        return True
    return False


def retrieve_scored_chunks(
    query: str,
    document_ids: List[str],
    top_k: int = 4,
    threshold: Optional[float] = None,
    api_key: Optional[str] = None,
) -> List[Tuple[Document, float]]:
    """
    Performs semantic similarity search across one or more persisted FAISS indexes.
    Caches loaded FAISS indexes and query embeddings in memory to keep chat latency low.
    Filters out low-relevance chunks when L2 distance exceeds `threshold`.
    """
    if not document_ids:
        return []

    embeddings = get_embedding_model(api_key=api_key)
    base_tag = f"{type(embeddings).__name__}:{getattr(embeddings, 'model_name', getattr(embeddings, 'model', ''))}"
    query_vec: Optional[List[float]] = None
    scored_results: List[Tuple[Document, float]] = []

    for doc_id in document_ids:
        store = _load_cached_store(str(doc_id), embeddings)
        if store is None:
            continue
        if query_vec is None:
            query_vec = _embed_query_cached(query, embeddings, cache_tag=base_tag)

        active_vec = query_vec
        # Handle indexes built with a different embedding dimension (e.g., 3072-dim Gemini vs 384-dim HF)
        if store.index.d != len(active_vec):
            effective_key = (api_key or "").strip() or (
                settings.gemini_api_key.strip() if settings.has_valid_gemini_key() else ""
            )
            if store.index.d == 3072 and effective_key:
                from app.rag.embeddings import _get_gemini_embeddings
                gem_emb = _get_gemini_embeddings(effective_key)
                gem_tag = f"gemini:{settings.gemini_embedding_model}"
                active_vec = _embed_query_cached(query, gem_emb, cache_tag=gem_tag)
            if store.index.d != len(active_vec):
                # Last-resort graceful fallback so a dimension mismatch never crashes chat with 500
                for d in load_document_chunks_ordered(str(doc_id), max_chunks=top_k):
                    scored_results.append((d, 0.0))
                continue

        for doc, score in store.similarity_search_with_score_by_vector(active_vec, k=top_k):
            score_val = float(score)
            if threshold is not None and score_val > threshold:
                continue
            scored_results.append((doc, score_val))

    # Lower L2 distance = higher relevance for normalized FAISS vectors
    scored_results.sort(key=lambda item: item[1])
    return scored_results[:top_k]


def load_document_chunks_ordered(
    document_id: str,
    max_chunks: int = 8,
) -> List[Document]:
    """
    Reads chunks directly from a persisted FAISS docstore sorted by (page, chunk_index).
    Avoids redundant network embedding calls for full-document features like Summaries
    and preserves natural page/chapter order.
    """
    path = _index_path(str(document_id))
    pkl_path = os.path.join(path, "index.pkl")
    if not os.path.exists(pkl_path):
        if not download_index_archive(str(document_id), path) or not os.path.exists(pkl_path):
            return []
    import pickle
    try:
        with open(pkl_path, "rb") as f:
            docstore, _ = pickle.load(f)
        docs_map = getattr(docstore, "_dict", {}) or {}
        docs = list(docs_map.values())
        docs.sort(
            key=lambda d: (
                int((d.metadata or {}).get("page", 0)),
                int((d.metadata or {}).get("chunk_index", 0)),
            )
        )
        return docs[:max_chunks] if max_chunks and max_chunks > 0 else docs
    except Exception:
        return []


def retrieve_relevant_chunks(
    query: str,
    document_ids: List[str],
    top_k: int = 4,
    threshold: Optional[float] = None,
    api_key: Optional[str] = None,
) -> List[Document]:
    return [
        doc
        for doc, _ in retrieve_scored_chunks(
            query,
            document_ids,
            top_k=top_k,
            threshold=threshold,
            api_key=api_key,
        )
    ]
