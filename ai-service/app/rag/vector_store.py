import os
import shutil
from typing import List, Optional, Tuple
from langchain_community.vectorstores import FAISS
from langchain_core.documents import Document
from app.config import settings
from app.rag.embeddings import get_embedding_model


def _index_path(document_id: str) -> str:
    os.makedirs(settings.faiss_index_dir, exist_ok=True)
    return os.path.join(settings.faiss_index_dir, f"doc_{document_id}")


def index_document_chunks(
    document_id: str,
    chunks: List[Document],
    api_key: Optional[str] = None,
) -> int:
    if not chunks:
        return 0
    embeddings = get_embedding_model(api_key=api_key)
    store = FAISS.from_documents(chunks, embeddings)
    store.save_local(_index_path(str(document_id)))
    return len(chunks)


def delete_document_index(document_id: str) -> bool:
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
    Filters out low-relevance chunks when L2 distance exceeds `threshold`.
    """
    if not document_ids:
        return []

    embeddings = get_embedding_model(api_key=api_key)
    scored_results: List[Tuple[Document, float]] = []

    for doc_id in document_ids:
        path = _index_path(str(doc_id))
        if not os.path.exists(path):
            continue
        store = FAISS.load_local(path, embeddings, allow_dangerous_deserialization=True)
        for doc, score in store.similarity_search_with_score(query, k=top_k):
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
