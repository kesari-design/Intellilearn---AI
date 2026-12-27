"""
Automated unit tests for IntelliLearn AI RAG pipeline, page preservation & FastAPI health.
Run from ai-service/: pytest
"""

from langchain_core.documents import Document
from app.ingestion.chunker import chunk_pages
from app.rag.chain import INSUFFICIENT_CONTEXT_EN, INSUFFICIENT_CONTEXT_TE, answer_with_rag
from evaluation.metrics import (
    citation_accuracy,
    mean_reciprocal_rank,
    precision_at_k,
    recall_at_k,
    refusal_accuracy,
)


def test_chunk_pages_preserves_page_metadata():
    pages = [
        {"page": 1, "text": "Backpropagation computes gradients via the chain rule across layers."},
        {"page": 2, "text": "Virtual memory uses demand paging and page replacement algorithms like LRU."},
    ]
    chunks = chunk_pages(pages, document_id="42", doc_title="CS Notes")
    assert len(chunks) == 2
    assert chunks[0].metadata["page"] == 1
    assert chunks[1].metadata["page"] == 2
    assert chunks[0].metadata["document_id"] == "42"
    assert chunks[0].metadata["doc_title"] == "CS Notes"


def test_empty_retrieval_returns_insufficient_context_english():
    resp = answer_with_rag("Who won the World Cup?", docs=[], language="en", scored_docs=[])
    assert resp.sufficientContext is False
    assert resp.content == INSUFFICIENT_CONTEXT_EN
    assert resp.citations == []


def test_empty_retrieval_returns_insufficient_context_telugu():
    resp = answer_with_rag("ప్రపంచ కప్ ఎవరు గెలిచారు?", docs=[], language="te", scored_docs=[])
    assert resp.sufficientContext is False
    assert resp.content == INSUFFICIENT_CONTEXT_TE
    assert resp.citations == []


def test_retrieval_metrics_calculations():
    assert precision_at_k([2, 5, 1, 8], {1, 5}, k=4) == 0.5
    assert recall_at_k([2, 5, 1, 8], {1, 5}, k=4) == 1.0
    assert mean_reciprocal_rank([[3, 2, 1], [5, 1]], [{1}, {5}]) == (1 / 3 + 1.0) / 2
    assert citation_accuracy([1, 2, 99], {1, 2, 3}) == 2 / 3
    assert refusal_accuracy([True, False, False], [True, False, True]) == 2 / 3


def test_health_endpoint_shape():
    from fastapi.testclient import TestClient
    from app.main import app

    client = TestClient(app)
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert "embeddingModel" in body
    assert "similarityThreshold" in body
