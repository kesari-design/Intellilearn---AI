# IntelliLearn AI — IEEE Research Methodology & Evaluation Guide

## 1. Research Problem
Students increasingly rely on general-purpose Large Language Models (LLMs) to study course PDFs, lecture slides, and scanned regional-language notes. Standalone LLMs frequently hallucinate facts, lose exact textbook page attribution, and struggle with bilingual (English / Telugu) academic material.

## 2. Research Gap
Simply combining FAISS, LangChain, and an LLM API is standard engineering practice, not a research novelty on its own. A defensible academic contribution requires **measurable evaluation** of:
- Cross-lingual retrieval degradation between English and Telugu queries over mixed-language PDFs.
- Unsupported-answer (out-of-context) hallucination reduction via calibrated similarity-threshold filtering vs. naive top-K retrieval.
- OCR noise impact on downstream citation accuracy for scanned handwritten notes.

## 3. Proposed Methodology & Architecture
1. **Page-Preserving Ingestion:** PyMuPDF extraction with Tesseract OCR (`eng+tel`) fallback, whitespace normalization, and recursive chunking that retains `(document_id, doc_title, page, chunk_index)` metadata.
2. **Multilingual Dense Indexing:** `paraphrase-multilingual-MiniLM-L12-v2` embeddings persisted per document in isolated FAISS vector indexes.
3. **Thresholded Grounded RAG:** Cosine/L2 similarity filtering (`SIMILARITY_THRESHOLD`) prior to Gemini invocation, paired with strict inline page-reference prompting and explicit insufficient-context refusal.
4. **Decoupled Evaluation Harness:** `ai-service/evaluation/run_eval.py` compares **Baseline RAG (no threshold)** vs. **Thresholded RAG** under identical embeddings, documents, and queries.

## 4. Evaluation Metrics
Implemented inside `ai-service/evaluation/metrics.py`:
- **Precision@K** and **Recall@K**
- **Mean Reciprocal Rank (MRR)**
- **Citation / Page-Reference Accuracy**
- **Refusal Accuracy** (answerable vs. unanswerable out-of-context queries)
- **End-to-End Response Latency (ms)**

> **Scientific Integrity Rule:** No experimental accuracy scores are fabricated inside this repository. Populate `eval_dataset.json` with verified ground-truth questions from your actual study PDFs and run `python -m evaluation.run_eval` to collect genuine, reproducible numbers for your paper.

## 5. Limitations & Future Work
- Single-node local FAISS storage should migrate to sharded/persistent object-backed vector storage for multi-region scale.
- OCR accuracy on cursive Telugu handwriting can be improved via fine-tuned TrOCR or vision-language layout parsers.
- Add automated faithfulness grading (e.g., NLI entailment checks) against cited passages.
