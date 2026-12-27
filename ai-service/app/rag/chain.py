import time
from typing import List, Optional, Tuple
from langchain_core.documents import Document
from app.rag.llm_providers import (
    ProviderConfig,
    has_effective_key,
    invoke_llm,
    is_api_key_auth_error,
    resolve_provider_config,
)
from app.schemas.models import ChatMessageInput, Citation, ChatQueryResponse

INSUFFICIENT_CONTEXT_EN = (
    "I could not find sufficient information about this topic in your uploaded document."
)
INSUFFICIENT_CONTEXT_TE = (
    "మీరు అప్‌లోడ్ చేసిన పత్రంలో ఈ అంశం గురించి తగినంత సమాచారం కనుగొనలేకపోయాను."
)


def _build_citations(scored_docs: List[Tuple[Document, float]]) -> List[Citation]:
    citations: List[Citation] = []
    for idx, (doc, score) in enumerate(scored_docs):
        meta = doc.metadata or {}
        citations.append(
            Citation(
                id=f"cit-{meta.get('document_id', 'doc')}-{meta.get('page', 0)}-{idx}",
                docId=str(meta.get("document_id", "")),
                docTitle=str(meta.get("doc_title", "Study Document")),
                page=int(meta.get("page", 1)),
                excerpt=doc.page_content[:260].strip(),
                score=round(score, 4),
            )
        )
    return citations


def _invoke_gemini(
    prompt: str,
    temperature: float = 0.2,
    api_key: Optional[str] = None,
    provider_config: Optional[ProviderConfig] = None,
) -> str:
    cfg = provider_config or resolve_provider_config(provider="GEMINI", api_key=api_key)
    return invoke_llm(prompt, temperature=temperature, provider_config=cfg)


def answer_with_rag(
    query: str,
    docs: List[Document],
    language: str = "en",
    scored_docs: Optional[List[Tuple[Document, float]]] = None,
    history: Optional[List[ChatMessageInput]] = None,
    api_key: Optional[str] = None,
    provider_config: Optional[ProviderConfig] = None,
) -> ChatQueryResponse:
    started = time.perf_counter()
    paired = scored_docs if scored_docs is not None else [(d, 0.0) for d in docs]
    citations = _build_citations(paired)
    target_lang = "Telugu (తెలుగు)" if language == "te" else "English"
    insufficient_msg = INSUFFICIENT_CONTEXT_TE if language == "te" else INSUFFICIENT_CONTEXT_EN

    if not paired:
        elapsed_ms = int((time.perf_counter() - started) * 1000)
        return ChatQueryResponse(
            content=insufficient_msg,
            language=language,
            citations=[],
            followUps=[],
            sufficientContext=False,
            latencyMs=elapsed_ms,
        )

    cfg = provider_config or resolve_provider_config(provider="GEMINI", api_key=api_key)
    if not has_effective_key(cfg):
        elapsed_ms = int((time.perf_counter() - started) * 1000)
        return ChatQueryResponse(
            content=(
                "Please connect your personal AI provider API key to generate AI answers. "
                "Retrieved document passages are attached as verified citations below."
            ),
            language=language,
            citations=citations,
            followUps=[],
            sufficientContext=True,
            latencyMs=elapsed_ms,
        )

    context_blocks = "\n\n".join(
        f"[Source: {c.docTitle}, p. {c.page}]\n{doc.page_content}"
        for c, (doc, _) in zip(citations, paired)
    )

    history_block = ""
    if history:
        trimmed = history[-6:]
        history_block = "Recent conversation:\n" + "\n".join(
            f"{m.role.upper()}: {m.content[:300]}" for m in trimmed
        ) + "\n\n"

    prompt = (
        f"You are IntelliLearn AI, a strict document-grounded academic study assistant.\n"
        f"Rules:\n"
        f"1. Answer ONLY using facts explicitly supported by the retrieved Context below.\n"
        f"2. Respond in {target_lang}. Preserve standard English technical terms when helpful.\n"
        f"3. Cite exact source pages inline as (p. X) ONLY from pages present in Context. Never invent page numbers.\n"
        f"4. If the Context does NOT contain sufficient evidence to answer the question, respond EXACTLY with:\n"
        f'   "{insufficient_msg}"\n\n'
        f"{history_block}"
        f"Context:\n{context_blocks}\n\n"
        f"Student question: {query}"
    )

    try:
        text = invoke_llm(prompt, temperature=0.2, provider_config=cfg)
    except Exception as exc:
        elapsed_ms = int((time.perf_counter() - started) * 1000)
        if is_api_key_auth_error(exc):
            return ChatQueryResponse(
                content="AI_KEY_INVALID: Your saved API key was rejected or revoked.",
                language=language,
                citations=[],
                followUps=[],
                sufficientContext=False,
                latencyMs=elapsed_ms,
            )
        return ChatQueryResponse(
            content=(
                "The AI language model could not complete this request right now. "
                "Please verify your API key, selected model, and network connectivity, then try again."
            ),
            language=language,
            citations=citations,
            followUps=[],
            sufficientContext=False,
            latencyMs=elapsed_ms,
        )

    stripped = text.strip()
    is_refusal = len(stripped) < 220 and (
        insufficient_msg.lower() in stripped.lower()
        or "could not find sufficient information" in stripped.lower()
    )
    elapsed_ms = int((time.perf_counter() - started) * 1000)

    follow_ups = (
        []
        if is_refusal
        else (
            [
                "ఈ అంశంపై 3 పరీక్షా పాయింట్లు ఇవ్వండి.",
                "ఈ సమాధానం నుండి ఫ్లాష్‌కార్డులు సూచించండి.",
            ]
            if language == "te"
            else [
                "Summarize this into 3 exam bullet points.",
                "Generate revision notes for this concept.",
            ]
        )
    )

    return ChatQueryResponse(
        content=text.strip(),
        language=language,
        citations=[] if is_refusal else citations,
        followUps=follow_ups,
        sufficientContext=not is_refusal,
        latencyMs=elapsed_ms,
    )
