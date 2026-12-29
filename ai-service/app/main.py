import hmac
import os
import tempfile
from typing import Optional
from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from app.config import settings
from app.schemas.models import (
    ChatQueryRequest,
    ChatQueryResponse,
    GenerateRequest,
    IngestRequest,
    IngestResponse,
)
from app.ingestion.pdf_parser import parse_pdf_pages
from app.ingestion.chunker import chunk_pages
from app.rag.vector_store import (
    delete_document_index,
    index_document_chunks,
    load_document_chunks_ordered,
    retrieve_relevant_chunks,
    retrieve_scored_chunks,
)
from app.rag.remote_storage import is_enabled as is_remote_storage_enabled
from app.rag.chain import answer_with_rag
from app.rag.llm_providers import (
    ProviderConfig,
    list_provider_metadata,
    resolve_provider_config,
    validate_provider_key,
)
from app.generators.learning_gen import (
    generate_interview_questions,
    generate_revision_notes,
    generate_structured_flashcards,
    generate_structured_quiz,
    generate_summary,
)

app = FastAPI(
    title="IntelliLearn AI Microservice",
    description="RAG, OCR, Multilingual Embeddings & Multi-Provider LLM Generation Service",
    version="1.1.0",
)

origins = [o.strip() for o in settings.allowed_origins.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class KeyValidateBody(BaseModel):
    provider: Optional[str] = "GEMINI"
    model: Optional[str] = ""
    baseUrl: Optional[str] = ""


def _verify_internal_token(
    x_internal_token: Optional[str] = Header(default=None, alias="X-Internal-Token"),
) -> None:
    expected = (settings.internal_api_token or "").strip()
    if not expected:
        return  # Local development mode (token unset)
    provided = (x_internal_token or "").strip()
    if not provided or not hmac.compare_digest(provided, expected):
        raise HTTPException(status_code=403, detail="Forbidden: invalid internal service token.")


def _extract_provider_config(
    x_ai_provider: Optional[str] = None,
    x_ai_api_key: Optional[str] = None,
    x_ai_model: Optional[str] = None,
    x_ai_base_url: Optional[str] = None,
    x_gemini_api_key: Optional[str] = None,
) -> ProviderConfig:
    effective_key = (x_ai_api_key or "").strip() or (x_gemini_api_key or "").strip()
    effective_provider = (x_ai_provider or "").strip() or ("GEMINI" if x_gemini_api_key else "")
    return resolve_provider_config(
        provider=effective_provider,
        api_key=effective_key,
        model=x_ai_model,
        base_url=x_ai_base_url,
    )


def _embedding_key_for_config(cfg: ProviderConfig) -> Optional[str]:
    """
    Only pass a student's BYOK key into Gemini embedding fallback when the selected
    provider is GEMINI. Non-Gemini LLM keys must never be sent to Gemini embeddings
    so FAISS indexes remain consistent across all providers.
    """
    if cfg.normalized_provider() == "GEMINI" and cfg.api_key:
        return cfg.api_key
    return None


@app.get("/api/v1/health")
def health():
    emb_provider = (settings.embedding_provider or "auto").strip().lower()
    active_emb_model = (
        settings.gemini_embedding_model if emb_provider == "gemini" else settings.embedding_model
    )
    return {
        "status": "ok",
        "service": "intellilearn-ai-service",
        "model": settings.gemini_model,
        "embeddingProvider": settings.embedding_provider,
        "embeddingModel": active_emb_model,
        "similarityThreshold": settings.similarity_threshold,
        "geminiConfigured": settings.has_valid_gemini_key(),
        "persistentStorage": is_remote_storage_enabled(),
    }


@app.get("/api/v1/keys/providers", dependencies=[Depends(_verify_internal_token)])
def get_providers():
    return {"providers": list_provider_metadata()}


@app.post("/api/v1/keys/validate", dependencies=[Depends(_verify_internal_token)])
def validate_key(
    body: Optional[KeyValidateBody] = None,
    x_ai_provider: Optional[str] = Header(default=None, alias="X-AI-Provider"),
    x_ai_api_key: Optional[str] = Header(default=None, alias="X-AI-Api-Key"),
    x_ai_model: Optional[str] = Header(default=None, alias="X-AI-Model"),
    x_ai_base_url: Optional[str] = Header(default=None, alias="X-AI-Base-Url"),
    x_gemini_api_key: Optional[str] = Header(default=None, alias="X-Gemini-Api-Key"),
):
    payload = body or KeyValidateBody()
    provider = (x_ai_provider or payload.provider or "GEMINI").strip().upper()
    api_key = (x_ai_api_key or x_gemini_api_key or "").strip()
    model = (x_ai_model or payload.model or "").strip()
    base_url = (x_ai_base_url or payload.baseUrl or "").strip()
    return validate_provider_key(
        provider=provider,
        api_key=api_key,
        model=model,
        base_url=base_url,
    )


@app.post("/api/v1/gemini/validate", dependencies=[Depends(_verify_internal_token)])
def validate_gemini_key(x_gemini_api_key: Optional[str] = Header(default=None, alias="X-Gemini-Api-Key")):
    return validate_provider_key(
        provider="GEMINI",
        api_key=(x_gemini_api_key or "").strip(),
    )


@app.post("/api/v1/ingest-upload", response_model=IngestResponse, dependencies=[Depends(_verify_internal_token)])
async def ingest_uploaded_document(
    file: UploadFile = File(...),
    documentId: str = Form(...),
    docTitle: str = Form("Study Document"),
    enableOcr: bool = Form(True),
    x_ai_provider: Optional[str] = Header(default=None, alias="X-AI-Provider"),
    x_ai_api_key: Optional[str] = Header(default=None, alias="X-AI-Api-Key"),
    x_gemini_api_key: Optional[str] = Header(default=None, alias="X-Gemini-Api-Key"),
):
    filename = (file.filename or "document.pdf").strip()
    if not filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files (.pdf) are allowed.")

    tmp_path = ""
    try:
        content = await file.read()
        if not content:
            raise HTTPException(status_code=400, detail="Uploaded PDF file cannot be empty.")
        if len(content) > 50 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="PDF file exceeds the 50 MB limit.")

        with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as tmp:
            tmp.write(content)
            tmp_path = tmp.name

        cfg = _extract_provider_config(
            x_ai_provider=x_ai_provider,
            x_ai_api_key=x_ai_api_key,
            x_gemini_api_key=x_gemini_api_key,
        )
        pages, used_ocr = parse_pdf_pages(tmp_path, enable_ocr=enableOcr)
        chunks = chunk_pages(pages, str(documentId), docTitle)
        indexed = index_document_chunks(
            str(documentId),
            chunks,
            api_key=_embedding_key_for_config(cfg),
        )
        excerpt = pages[0]["text"][:280].strip() if pages else ""
        return IngestResponse(
            documentId=str(documentId),
            pagesProcessed=len(pages),
            chunksIndexed=indexed,
            usedOcr=used_ocr,
            excerpt=excerpt,
        )
    except HTTPException:
        raise
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Ingestion failed: {exc}") from exc
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except OSError:
                pass


@app.post("/api/v1/ingest", response_model=IngestResponse, dependencies=[Depends(_verify_internal_token)])
def ingest_document(
    req: IngestRequest,
    x_ai_provider: Optional[str] = Header(default=None, alias="X-AI-Provider"),
    x_ai_api_key: Optional[str] = Header(default=None, alias="X-AI-Api-Key"),
    x_gemini_api_key: Optional[str] = Header(default=None, alias="X-Gemini-Api-Key"),
):
    try:
        cfg = _extract_provider_config(
            x_ai_provider=x_ai_provider,
            x_ai_api_key=x_ai_api_key,
            x_gemini_api_key=x_gemini_api_key,
        )
        pages, used_ocr = parse_pdf_pages(req.filePath, enable_ocr=req.enableOcr)
        chunks = chunk_pages(pages, str(req.documentId), req.docTitle)
        indexed = index_document_chunks(
            str(req.documentId),
            chunks,
            api_key=_embedding_key_for_config(cfg),
        )
        excerpt = pages[0]["text"][:280].strip() if pages else ""
        return IngestResponse(
            documentId=str(req.documentId),
            pagesProcessed=len(pages),
            chunksIndexed=indexed,
            usedOcr=used_ocr,
            excerpt=excerpt,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Ingestion failed: {exc}") from exc


@app.delete("/api/v1/documents/{document_id}", dependencies=[Depends(_verify_internal_token)])
def delete_index(document_id: str):
    removed = delete_document_index(document_id)
    return {"documentId": document_id, "indexRemoved": removed}


@app.post("/api/v1/chat/query", response_model=ChatQueryResponse, dependencies=[Depends(_verify_internal_token)])
def chat_query(
    req: ChatQueryRequest,
    x_ai_provider: Optional[str] = Header(default=None, alias="X-AI-Provider"),
    x_ai_api_key: Optional[str] = Header(default=None, alias="X-AI-Api-Key"),
    x_ai_model: Optional[str] = Header(default=None, alias="X-AI-Model"),
    x_ai_base_url: Optional[str] = Header(default=None, alias="X-AI-Base-Url"),
    x_gemini_api_key: Optional[str] = Header(default=None, alias="X-Gemini-Api-Key"),
):
    cfg = _extract_provider_config(
        x_ai_provider=x_ai_provider,
        x_ai_api_key=x_ai_api_key,
        x_ai_model=x_ai_model,
        x_ai_base_url=x_ai_base_url,
        x_gemini_api_key=x_gemini_api_key,
    )
    doc_ids = [str(d) for d in req.documentIds]
    threshold = req.similarityThreshold if req.similarityThreshold is not None else settings.similarity_threshold
    scored = retrieve_scored_chunks(
        req.query,
        doc_ids,
        top_k=req.topK,
        threshold=threshold,
        api_key=_embedding_key_for_config(cfg),
    )
    docs = [doc for doc, _ in scored]
    return answer_with_rag(
        req.query,
        docs,
        language=req.language,
        scored_docs=scored,
        history=req.history,
        provider_config=cfg,
    )


@app.get("/api/v1/summaries/{document_id}", dependencies=[Depends(_verify_internal_token)])
def get_summary(
    document_id: str,
    lang: str = "en",
    mode: str = "short",
    x_ai_provider: Optional[str] = Header(default=None, alias="X-AI-Provider"),
    x_ai_api_key: Optional[str] = Header(default=None, alias="X-AI-Api-Key"),
    x_ai_model: Optional[str] = Header(default=None, alias="X-AI-Model"),
    x_ai_base_url: Optional[str] = Header(default=None, alias="X-AI-Base-Url"),
    x_gemini_api_key: Optional[str] = Header(default=None, alias="X-Gemini-Api-Key"),
):
    cfg = _extract_provider_config(x_ai_provider, x_ai_api_key, x_ai_model, x_ai_base_url, x_gemini_api_key)
    max_chunks = 6 if mode in ("short", "points") else 8
    docs = load_document_chunks_ordered(document_id, max_chunks=max_chunks)
    if not docs:
        docs = retrieve_relevant_chunks(
            "Summarize core concepts, definitions, formulas, and chapter takeaways.",
            [document_id],
            top_k=max_chunks,
            threshold=None,
            api_key=_embedding_key_for_config(cfg),
        )
    return generate_summary(docs, mode=mode, language=lang, provider_config=cfg)


@app.post("/api/v1/summaries/{document_id}/regenerate", dependencies=[Depends(_verify_internal_token)])
def regenerate_summary(
    document_id: str,
    lang: str = "en",
    mode: str = "short",
    x_ai_provider: Optional[str] = Header(default=None, alias="X-AI-Provider"),
    x_ai_api_key: Optional[str] = Header(default=None, alias="X-AI-Api-Key"),
    x_ai_model: Optional[str] = Header(default=None, alias="X-AI-Model"),
    x_ai_base_url: Optional[str] = Header(default=None, alias="X-AI-Base-Url"),
    x_gemini_api_key: Optional[str] = Header(default=None, alias="X-Gemini-Api-Key"),
):
    cfg = _extract_provider_config(x_ai_provider, x_ai_api_key, x_ai_model, x_ai_base_url, x_gemini_api_key)
    max_chunks = 6 if mode in ("short", "points") else 8
    docs = load_document_chunks_ordered(document_id, max_chunks=max_chunks)
    if not docs:
        docs = retrieve_relevant_chunks(
            "Summarize core concepts, definitions, formulas, and chapter takeaways.",
            [document_id],
            top_k=max_chunks,
            threshold=None,
            api_key=_embedding_key_for_config(cfg),
        )
    return generate_summary(docs, mode=mode, language=lang, provider_config=cfg)


@app.post("/api/v1/generate/flashcards", dependencies=[Depends(_verify_internal_token)])
def generate_flashcards(
    req: GenerateRequest,
    x_ai_provider: Optional[str] = Header(default=None, alias="X-AI-Provider"),
    x_ai_api_key: Optional[str] = Header(default=None, alias="X-AI-Api-Key"),
    x_ai_model: Optional[str] = Header(default=None, alias="X-AI-Model"),
    x_ai_base_url: Optional[str] = Header(default=None, alias="X-AI-Base-Url"),
    x_gemini_api_key: Optional[str] = Header(default=None, alias="X-Gemini-Api-Key"),
):
    cfg = _extract_provider_config(x_ai_provider, x_ai_api_key, x_ai_model, x_ai_base_url, x_gemini_api_key)
    docs = load_document_chunks_ordered(str(req.documentId), max_chunks=6)
    if not docs:
        docs = retrieve_relevant_chunks(
            "key definitions, facts, concepts, dates, names, and takeaways",
            [str(req.documentId)],
            top_k=6,
            threshold=None,
            api_key=_embedding_key_for_config(cfg),
        )
    return generate_structured_flashcards(
        docs, count=req.count, language=req.language, provider_config=cfg
    )


@app.post("/api/v1/generate/quiz", dependencies=[Depends(_verify_internal_token)])
def generate_quiz(
    req: GenerateRequest,
    x_ai_provider: Optional[str] = Header(default=None, alias="X-AI-Provider"),
    x_ai_api_key: Optional[str] = Header(default=None, alias="X-AI-Api-Key"),
    x_ai_model: Optional[str] = Header(default=None, alias="X-AI-Model"),
    x_ai_base_url: Optional[str] = Header(default=None, alias="X-AI-Base-Url"),
    x_gemini_api_key: Optional[str] = Header(default=None, alias="X-Gemini-Api-Key"),
):
    cfg = _extract_provider_config(x_ai_provider, x_ai_api_key, x_ai_model, x_ai_base_url, x_gemini_api_key)
    docs = load_document_chunks_ordered(str(req.documentId), max_chunks=6)
    if not docs:
        docs = retrieve_relevant_chunks(
            "important concepts, facts, names, dates, and principles for MCQ testing",
            [str(req.documentId)],
            top_k=6,
            threshold=None,
            api_key=_embedding_key_for_config(cfg),
        )
    return generate_structured_quiz(
        docs,
        count=req.count,
        difficulty=req.difficulty,
        language=req.language,
        provider_config=cfg,
    )


@app.post("/api/v1/generate/notes", dependencies=[Depends(_verify_internal_token)])
def generate_notes(
    req: GenerateRequest,
    x_ai_provider: Optional[str] = Header(default=None, alias="X-AI-Provider"),
    x_ai_api_key: Optional[str] = Header(default=None, alias="X-AI-Api-Key"),
    x_ai_model: Optional[str] = Header(default=None, alias="X-AI-Model"),
    x_ai_base_url: Optional[str] = Header(default=None, alias="X-AI-Base-Url"),
    x_gemini_api_key: Optional[str] = Header(default=None, alias="X-Gemini-Api-Key"),
):
    cfg = _extract_provider_config(x_ai_provider, x_ai_api_key, x_ai_model, x_ai_base_url, x_gemini_api_key)
    docs = load_document_chunks_ordered(str(req.documentId), max_chunks=6)
    if not docs:
        docs = retrieve_relevant_chunks(
            "definitions, concepts, facts, and formulas for exam revision",
            [str(req.documentId)],
            top_k=6,
            api_key=_embedding_key_for_config(cfg),
        )
    return generate_revision_notes(docs, language=req.language, provider_config=cfg)


@app.post("/api/v1/generate/interview-questions", dependencies=[Depends(_verify_internal_token)])
def generate_interview(
    req: GenerateRequest,
    x_ai_provider: Optional[str] = Header(default=None, alias="X-AI-Provider"),
    x_ai_api_key: Optional[str] = Header(default=None, alias="X-AI-Api-Key"),
    x_ai_model: Optional[str] = Header(default=None, alias="X-AI-Model"),
    x_ai_base_url: Optional[str] = Header(default=None, alias="X-AI-Base-Url"),
    x_gemini_api_key: Optional[str] = Header(default=None, alias="X-Gemini-Api-Key"),
):
    cfg = _extract_provider_config(x_ai_provider, x_ai_api_key, x_ai_model, x_ai_base_url, x_gemini_api_key)
    docs = load_document_chunks_ordered(str(req.documentId), max_chunks=6)
    if not docs:
        docs = retrieve_relevant_chunks(
            "core concepts, architecture, trade-offs, and technical principles",
            [str(req.documentId)],
            top_k=6,
            api_key=_embedding_key_for_config(cfg),
        )
    return generate_interview_questions(
        docs,
        difficulty=req.difficulty,
        count=req.count,
        language=req.language,
        provider_config=cfg,
    )
