"""
Standard Information Retrieval & RAG Evaluation Metrics for IEEE-style experiments.
All functions operate on genuine runtime outputs — never fabricate scores.
"""

from typing import Iterable, List, Set


def precision_at_k(retrieved_pages: List[int], relevant_pages: Set[int], k: int) -> float:
    if k <= 0:
        return 0.0
    top_k = retrieved_pages[:k]
    hits = sum(1 for p in top_k if p in relevant_pages)
    return hits / float(k)


def recall_at_k(retrieved_pages: List[int], relevant_pages: Set[int], k: int) -> float:
    if not relevant_pages:
        return 0.0
    top_k = set(retrieved_pages[:k])
    hits = len(top_k.intersection(relevant_pages))
    return hits / float(len(relevant_pages))


def mean_reciprocal_rank(queries_retrieved: Iterable[List[int]], queries_relevant: Iterable[Set[int]]) -> float:
    rr_scores: List[float] = []
    for retrieved, relevant in zip(queries_retrieved, queries_relevant):
        rr = 0.0
        for rank, page in enumerate(retrieved, start=1):
            if page in relevant:
                rr = 1.0 / float(rank)
                break
        rr_scores.append(rr)
    return sum(rr_scores) / float(len(rr_scores)) if rr_scores else 0.0


def citation_accuracy(cited_pages: List[int], valid_document_pages: Set[int]) -> float:
    if not cited_pages:
        return 0.0
    valid = sum(1 for p in cited_pages if p in valid_document_pages)
    return valid / float(len(cited_pages))


def refusal_accuracy(predictions_sufficient: List[bool], ground_truth_answerable: List[bool]) -> float:
    if not ground_truth_answerable:
        return 0.0
    correct = sum(1 for pred, truth in zip(predictions_sufficient, ground_truth_answerable) if pred == truth)
    return correct / float(len(ground_truth_answerable))
