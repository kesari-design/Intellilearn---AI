from concurrent.futures import ThreadPoolExecutor
import json
import re
from typing import List, Optional
from langchain_core.documents import Document
from app.rag.chain import _invoke_gemini, answer_with_rag, is_api_key_auth_error
from app.rag.llm_providers import ProviderConfig, describe_llm_error


def _extract_json_array(raw_text: str) -> list:
    """Safely extracts a JSON array from an LLM response (handles ```json fences)."""
    cleaned = raw_text.strip()
    fence_match = re.search(r"```(?:json)?\s*(\[[\s\S]*?\])\s*```", cleaned)
    if fence_match:
        cleaned = fence_match.group(1)
    else:
        start = cleaned.find("[")
        end = cleaned.rfind("]")
        if start != -1 and end != -1 and end > start:
            cleaned = cleaned[start: end + 1]
    try:
        parsed = json.loads(cleaned)
        return parsed if isinstance(parsed, list) else []
    except Exception:
        return []


def _extract_json_object(raw_text: str) -> dict:
    """Safely extracts a JSON object from an LLM response (handles ```json fences)."""
    cleaned = raw_text.strip()
    fence_match = re.search(r"```(?:json)?\s*(\{[\s\S]*?\})\s*```", cleaned)
    if fence_match:
        cleaned = fence_match.group(1)
    else:
        start = cleaned.find("{")
        end = cleaned.rfind("}")
        if start != -1 and end != -1 and end > start:
            cleaned = cleaned[start: end + 1]
    try:
        parsed = json.loads(cleaned)
        return parsed if isinstance(parsed, dict) else {}
    except Exception:
        return {}


def _build_summary_citations(docs: List[Document]) -> list:
    citations = []
    for idx, doc in enumerate(docs):
        meta = doc.metadata or {}
        citations.append({
            "id": f"cit-{meta.get('document_id', 'doc')}-{meta.get('page', 1)}-{idx}",
            "docId": str(meta.get("document_id", "")),
            "docTitle": str(meta.get("doc_title", "Study Document")),
            "page": int(meta.get("page", 1)),
            "excerpt": doc.page_content[:240].strip(),
        })
    return citations


def generate_structured_flashcards(
    docs: List[Document],
    count: int = 5,
    language: str = "en",
    api_key: Optional[str] = None,
    provider_config: Optional[ProviderConfig] = None,
) -> dict:
    if not docs:
        return {"cards": [], "sufficientContext": False}

    target_lang = "Telugu (తెలుగు)" if language == "te" else "English"
    context = "\n\n".join(
        f"[Page {d.metadata.get('page', 1)}]\n{d.page_content}" for d in docs
    )
    prompt = (
        f"You are IntelliLearn AI. Generate EXACTLY {count} concise study flashcards strictly from the Context below.\n"
        f"Respond in {target_lang}. Preserve standard technical terms and names.\n"
        "Return ONLY a valid JSON array (no extra commentary) with objects having EXACT keys:\n"
        '[{"front": "Question?", "back": "Concise grounded answer (p. X).", "difficulty": "easy|medium|hard", "chapter": "p. X"}]\n\n'
        f"Context:\n{context}"
    )
    try:
        raw = _invoke_gemini(prompt, temperature=0.25, api_key=api_key, provider_config=provider_config)
        items = _extract_json_array(raw)
        normalized = []
        for item in items[:count]:
            if not isinstance(item, dict):
                continue
            front = str(item.get("front", "")).strip()
            back = str(item.get("back", "")).strip()
            if not front or not back:
                continue
            diff = str(item.get("difficulty", "medium")).strip().lower()
            if diff not in {"easy", "medium", "hard"}:
                diff = "medium"
            normalized.append({
                "front": front,
                "back": back,
                "difficulty": diff,
                "chapter": str(item.get("chapter", "p. 1"))[:40],
            })
        return {"cards": normalized, "sufficientContext": len(normalized) > 0}
    except Exception as exc:
        if is_api_key_auth_error(exc):
            return {"cards": [], "sufficientContext": False, "errorCode": "AI_KEY_INVALID"}
        msg = describe_llm_error(exc, provider_config)
        return {"cards": [], "sufficientContext": False, "errorMessage": msg}


def generate_structured_quiz(
    docs: List[Document],
    count: int = 5,
    difficulty: str = "mixed",
    language: str = "en",
    api_key: Optional[str] = None,
    provider_config: Optional[ProviderConfig] = None,
) -> dict:
    if not docs:
        return {"questions": [], "sufficientContext": False}

    target_lang = "Telugu (తెలుగు)" if language == "te" else "English"
    context = "\n\n".join(
        f"[Page {d.metadata.get('page', 1)}]\n{d.page_content}" for d in docs
    )
    prompt = (
        f"You are IntelliLearn AI. Generate EXACTLY {count} MCQ / True-False quiz questions strictly from the Context below.\n"
        f"Difficulty focus: {difficulty}. Language: {target_lang}.\n"
        "Every question MUST be verifiable from the Context. Use real page numbers only.\n"
        "Return ONLY a valid JSON array (no extra prose) with objects having EXACT keys:\n"
        '[{"type": "mcq", "difficulty": "easy|medium|hard", "page": 1, "question": "...", "options": ["Opt A", "Opt B", "Opt C", "Opt D"], "answer": "Opt A", "explanation": "..."}]\n'
        'For True/False set "type": "tf", "options": ["True", "False"], "answer": "True" or "False".\n'
        "Make sure 'answer' matches one of the strings in 'options' verbatim.\n\n"
        f"Context:\n{context}"
    )
    try:
        raw = _invoke_gemini(prompt, temperature=0.25, api_key=api_key, provider_config=provider_config)
        items = _extract_json_array(raw)
        normalized = []
        for item in items[:count]:
            if not isinstance(item, dict):
                continue
            q_text = str(item.get("question", "")).strip()
            answer = str(item.get("answer", "")).strip()
            options = [str(o).strip() for o in (item.get("options") or []) if str(o).strip()]
            if not q_text or not answer:
                continue
            q_type = str(item.get("type", "mcq")).strip().lower()
            if q_type not in {"mcq", "tf", "blank"}:
                q_type = "mcq"
            if q_type == "tf" and not options:
                options = ["True", "False"]
            if q_type == "mcq" and len(options) < 2:
                continue
            if q_type in {"mcq", "tf"} and answer not in options:
                options[0] = answer
            diff = str(item.get("difficulty", "medium")).strip().lower()
            if diff not in {"easy", "medium", "hard"}:
                diff = "medium"
            try:
                page_num = max(1, int(item.get("page", 1)))
            except Exception:
                page_num = 1
            normalized.append({
                "type": q_type,
                "difficulty": diff,
                "page": page_num,
                "question": q_text,
                "options": options,
                "answer": answer,
                "explanation": str(item.get("explanation", "")).strip(),
            })
        return {"questions": normalized, "sufficientContext": len(normalized) > 0}
    except Exception as exc:
        if is_api_key_auth_error(exc):
            return {"questions": [], "sufficientContext": False, "errorCode": "AI_KEY_INVALID"}
        msg = describe_llm_error(exc, provider_config)
        return {"questions": [], "sufficientContext": False, "errorMessage": msg}


def generate_summary(
    docs: List[Document],
    mode: str = "short",
    language: str = "en",
    api_key: Optional[str] = None,
    provider_config: Optional[ProviderConfig] = None,
) -> dict:
    if not docs:
        return {
            "content": (
                "మీరు అప్‌లోడ్ చేసిన పత్రంలో తగినంత సమాచారం కనుగొనలేకపోయాను."
                if language == "te"
                else "I could not find sufficient information about this topic in your uploaded document."
            ),
            "language": language,
            "citations": [],
            "sufficientContext": False,
        }

    target_lang = "Telugu (తెలుగు)" if language == "te" else "English"
    context = "\n\n".join(
        f"[Source: {d.metadata.get('doc_title', 'Study Document')}, p. {d.metadata.get('page', 1)}]\n{d.page_content}"
        for d in docs
    )
    citations = _build_summary_citations(docs)

    # Structured Important Points for crisp UI checklist rendering
    if mode == "points":
        prompt = (
            f"You are IntelliLearn AI. Extract 5 to 8 most important key takeaways strictly from the Context below.\n"
            f"Respond in {target_lang}. Preserve standard English technical terms, names, and IDs.\n"
            "Include inline page references like (p. X) using ONLY real page numbers from Context.\n"
            "Do NOT use Markdown symbols like ** or ## inside items.\n"
            "Return ONLY a valid JSON object (no extra prose) with EXACT shape:\n"
            '{"points": ["First key takeaway (p. 1).", "Second key takeaway (p. 1)."]}\n\n'
            f"Context:\n{context}"
        )
        try:
            raw = _invoke_gemini(prompt, temperature=0.2, api_key=api_key, provider_config=provider_config)
            obj = _extract_json_object(raw)
            points = [
                re.sub(r"\*\*|__|`|^\s*[-*•\d.)]+\s*", "", str(p)).strip()
                for p in (obj.get("points") or [])
                if str(p).strip()
            ]
            if points:
                return {
                    "content": "\n".join(f"• {pt}" for pt in points),
                    "points": points,
                    "language": language,
                    "citations": citations,
                    "sufficientContext": True,
                }
        except Exception as exc:
            if is_api_key_auth_error(exc):
                return {
                    "content": "AI_KEY_INVALID: Your saved API key was rejected or revoked.",
                    "points": [],
                    "language": language,
                    "citations": [],
                    "sufficientContext": False,
                    "errorCode": "AI_KEY_INVALID",
                }
            msg = describe_llm_error(exc, provider_config)
            return {
                "content": msg,
                "points": [],
                "language": language,
                "citations": citations,
                "sufficientContext": False,
                "errorMessage": msg,
            }

    # Structured Exam Notes (Key Terms/Definitions/Facts + Likely Exam Questions)
    if mode == "exam":
        prompt = (
            f"You are IntelliLearn AI. Create concise, exam-ready study notes strictly from the Context below.\n"
            f"Respond in {target_lang}. Preserve standard English technical terms, names, dates, and IDs.\n"
            "IMPORTANT: If the document contains no mathematical formulas, include key terms, definitions, facts, names, dates, or concepts instead. NEVER refuse because formulas are absent.\n"
            "Do NOT use Markdown symbols like ** or ## inside values.\n"
            "Return ONLY a valid JSON object (no extra prose) with EXACT shape:\n"
            '{"terms": [{"term": "Term or Concept (p. 1)", "detail": "Concise grounded explanation from context."}], '
            '"questions": ["Likely question 1?", "Likely question 2?", "Likely question 3?"]}\n'
            "Provide 4 to 6 terms and 3 to 5 likely questions.\n\n"
            f"Context:\n{context}"
        )
        try:
            raw = _invoke_gemini(prompt, temperature=0.2, api_key=api_key, provider_config=provider_config)
            obj = _extract_json_object(raw)
            raw_terms = obj.get("terms") or []
            terms = []
            for item in raw_terms:
                if not isinstance(item, dict):
                    continue
                term = re.sub(r"\*\*|__|`|^\s*[-*•]+\s*", "", str(item.get("term", ""))).strip()
                detail = re.sub(r"\*\*|__|`", "", str(item.get("detail", ""))).strip()
                if term and detail:
                    terms.append({"term": term, "detail": detail})
            questions = [
                re.sub(r"\*\*|__|`|^\s*\d+[.)]\s*|^\s*[-*•]+\s*", "", str(q)).strip()
                for q in (obj.get("questions") or [])
                if str(q).strip()
            ]
            if terms or questions:
                lines = []
                if terms:
                    lines.append("Key Terms & Formulas:")
                    lines.extend(f"• {tm['term']}: {tm['detail']}" for tm in terms)
                if questions:
                    if lines:
                        lines.append("")
                    lines.append("Likely Exam Questions:")
                    lines.extend(f"{i + 1}. {q}" for i, q in enumerate(questions))
                return {
                    "content": "\n".join(lines),
                    "examNotes": {"terms": terms, "questions": questions},
                    "language": language,
                    "citations": citations,
                    "sufficientContext": True,
                }
        except Exception as exc:
            if is_api_key_auth_error(exc):
                return {
                    "content": "AI_KEY_INVALID: Your saved API key was rejected or revoked.",
                    "examNotes": {"terms": [], "questions": []},
                    "language": language,
                    "citations": [],
                    "sufficientContext": False,
                    "errorCode": "AI_KEY_INVALID",
                }
            msg = describe_llm_error(exc, provider_config)
            return {
                "content": msg,
                "examNotes": {"terms": [], "questions": []},
                "language": language,
                "citations": citations,
                "sufficientContext": False,
                "errorMessage": msg,
            }

    mode_prompts = {
        "short": "Write a crisp 4-sentence executive summary grounded strictly in the context with (p. X) citations. Do not use Markdown headings or ** stars.",
        "detailed": "Write a thorough, well-structured detailed summary covering all major concepts and page references (p. X).",
        "chapter": "Produce a chapter-wise / section-wise summary preserving page numbers (p. X).",
        "topic": "Organize a topic-wise summary with clear headings and key explanations.",
        "points": "List 5 to 8 important concepts and key takeaways as concise bullet points with (p. X) citations. Avoid ** markdown stars.",
        "exam": "Extract 4 to 6 key terms, definitions, facts, or formulas (if present; do not refuse if formulas are absent) and 3 likely exam questions grounded strictly in the context with (p. X) citations.",
    }
    instruction = mode_prompts.get(mode, mode_prompts["short"])

    # Only use map-reduce for genuinely large chunk sets (> 12 chunks);
    # run partial batches concurrently instead of sequentially.
    if len(docs) > 12:
        batches = [docs[idx: idx + 6] for idx in range(0, len(docs), 6)]
        batch_summaries: List[Document] = []
        with ThreadPoolExecutor(max_workers=min(4, len(batches))) as executor:
            futures = [
                executor.submit(
                    answer_with_rag,
                    "Condense the key facts, definitions, and page numbers from these excerpts.",
                    batch,
                    language,
                    None,
                    None,
                    api_key,
                    provider_config,
                )
                for batch in batches
            ]
            for batch, fut in zip(batches, futures):
                partial = fut.result()
                if partial.sufficientContext and partial.content:
                    batch_summaries.append(
                        Document(page_content=partial.content, metadata=batch[0].metadata)
                    )
        if batch_summaries:
            return answer_with_rag(
                instruction,
                batch_summaries,
                language=language,
                api_key=api_key,
                provider_config=provider_config,
            ).model_dump()

    return answer_with_rag(instruction, docs, language=language, api_key=api_key, provider_config=provider_config).model_dump()


def generate_revision_notes(
    docs: List[Document],
    language: str = "en",
    api_key: Optional[str] = None,
    provider_config: Optional[ProviderConfig] = None,
) -> dict:
    prompt = (
        "Generate concise, exam-ready Markdown revision notes strictly from the provided document context.\n"
        "Include these sections:\n"
        "## Key Definitions\n"
        "## Core Concepts & Facts\n"
        "## Formulas (only if present in context)\n"
        "## Exam-Oriented Points\n"
        "## Quick Revision Checklist\n"
        "Include inline page references (p. X)."
    )
    return answer_with_rag(prompt, docs, language=language, api_key=api_key, provider_config=provider_config).model_dump()


def generate_interview_questions(
    docs: List[Document],
    difficulty: str = "mixed",
    count: int = 6,
    language: str = "en",
    api_key: Optional[str] = None,
    provider_config: Optional[ProviderConfig] = None,
) -> dict:
    prompt = (
        f"Generate {count} document-grounded interview questions (difficulty focus: {difficulty}).\n"
        "Cover Basic, Intermediate, Advanced, Technical, and Conceptual tiers.\n"
        "For EVERY question include:\n"
        "- Question\n"
        "- Category & Difficulty\n"
        "- Model Answer\n"
        "- Brief Explanation\n"
        "- Source page reference (p. X) strictly from the context.\n"
        "Format cleanly in Markdown."
    )
    return answer_with_rag(prompt, docs, language=language, api_key=api_key, provider_config=provider_config).model_dump()


def generate_concept_map(
    docs: List[Document],
    language: str = "en",
    api_key: Optional[str] = None,
    provider_config: Optional[ProviderConfig] = None,
) -> dict:
    instruction = (
        "Extract 6 core concepts and their directional relationships "
        "(depends, relates, enables) strictly from the context as structured Markdown."
    )
    return answer_with_rag(instruction, docs, language=language, api_key=api_key, provider_config=provider_config).model_dump()
