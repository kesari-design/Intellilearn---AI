"""
Reproducible RAG Comparison Runner:
  Mode A (baseline): top-k FAISS retrieval with NO similarity threshold.
  Mode B (proposed): top-k FAISS retrieval WITH similarity threshold filtering + strict refusal prompt.

Run from ai-service/:
  python -m evaluation.run_eval --dataset evaluation/eval_dataset.json --out evaluation/results.json
"""

import argparse
import json
import statistics
import time
from pathlib import Path
from typing import List, Set

from app.config import settings
from app.rag.vector_store import retrieve_scored_chunks
from app.rag.chain import answer_with_rag
from evaluation.metrics import (
    mean_reciprocal_rank,
    precision_at_k,
    recall_at_k,
    refusal_accuracy,
)


def evaluate_mode(samples: list, k: int, threshold: float | None, call_llm: bool) -> dict:
    p_scores: List[float] = []
    r_scores: List[float] = []
    all_retrieved: List[List[int]] = []
    all_relevant: List[Set[int]] = []
    sufficient_preds: List[bool] = []
    answerable_truth: List[bool] = []
    latencies_ms: List[float] = []

    for item in samples:
        rel_pages = set(item.get("relevantPages", []))
        is_answerable = bool(item.get("answerable", True))
        t0 = time.perf_counter()

        scored = retrieve_scored_chunks(
            item["query"],
            [str(item["documentId"])],
            top_k=k,
            threshold=threshold,
        )
        retrieved_pages = [int(doc.metadata.get("page", -1)) for doc, _ in scored]

        if call_llm:
            resp = answer_with_rag(
                item["query"],
                [doc for doc, _ in scored],
                language=item.get("language", "en"),
                scored_docs=scored,
            )
            sufficient_preds.append(resp.sufficientContext)
        else:
            sufficient_preds.append(len(scored) > 0)

        latencies_ms.append((time.perf_counter() - t0) * 1000.0)
        answerable_truth.append(is_answerable)

        if is_answerable:
            p_scores.append(precision_at_k(retrieved_pages, rel_pages, k))
            r_scores.append(recall_at_k(retrieved_pages, rel_pages, k))
            all_retrieved.append(retrieved_pages)
            all_relevant.append(rel_pages)

    return {
        "topK": k,
        "similarityThreshold": threshold,
        "samplesEvaluated": len(samples),
        "precisionAtK": round(statistics.mean(p_scores), 4) if p_scores else None,
        "recallAtK": round(statistics.mean(r_scores), 4) if r_scores else None,
        "mrr": round(mean_reciprocal_rank(all_retrieved, all_relevant), 4) if all_retrieved else None,
        "refusalAccuracy": round(refusal_accuracy(sufficient_preds, answerable_truth), 4),
        "avgLatencyMs": round(statistics.mean(latencies_ms), 2) if latencies_ms else None,
    }


def main():
    parser = argparse.ArgumentParser(description="Evaluate baseline vs thresholded multilingual RAG.")
    parser.add_argument("--dataset", required=True, help="Path to verified ground-truth JSON dataset")
    parser.add_argument("--k", type=int, default=4, help="Top-K retrieval depth")
    parser.add_argument("--threshold", type=float, default=settings.similarity_threshold)
    parser.add_argument("--call-llm", action="store_true", help="Invoke Gemini for full end-to-end refusal check")
    parser.add_argument("--out", default="evaluation/results.json")
    args = parser.parse_args()

    payload = json.loads(Path(args.dataset).read_text(encoding="utf-8"))
    samples = payload.get("samples", [])
    report = {
        "config": {
            "embeddingModel": settings.embedding_model,
            "geminiModel": settings.gemini_model,
            "calledLlm": args.call_llm,
        },
        "baselineRag": evaluate_mode(samples, k=args.k, threshold=None, call_llm=args.call_llm),
        "thresholdedRag": evaluate_mode(samples, k=args.k, threshold=args.threshold, call_llm=args.call_llm),
    }

    Path(args.out).write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
