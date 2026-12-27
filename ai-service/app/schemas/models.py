from typing import List, Optional
from pydantic import BaseModel, Field


class IngestRequest(BaseModel):
    documentId: str | int
    docTitle: str
    filePath: str
    enableOcr: bool = True


class IngestResponse(BaseModel):
    documentId: str
    pagesProcessed: int
    chunksIndexed: int
    usedOcr: bool
    excerpt: str = ""


class ChatMessageInput(BaseModel):
    role: str
    content: str


class ChatQueryRequest(BaseModel):
    query: str = Field(..., min_length=1)
    documentIds: List[str | int] = Field(default_factory=list)
    language: str = "en"
    topK: int = Field(default=4, ge=1, le=12)
    similarityThreshold: Optional[float] = None
    history: List[ChatMessageInput] = Field(default_factory=list)


class Citation(BaseModel):
    id: str
    docId: str
    docTitle: str
    page: int
    chapter: Optional[str] = None
    excerpt: str
    score: Optional[float] = None


class ChatQueryResponse(BaseModel):
    content: str
    language: str
    citations: List[Citation]
    followUps: List[str] = Field(default_factory=list)
    sufficientContext: bool = True
    latencyMs: int = 0


class GenerateRequest(BaseModel):
    documentId: str | int
    docTitle: str = "Study Document"
    language: str = "en"
    mode: str = "short"
    count: int = Field(default=5, ge=1, le=20)
    difficulty: str = "mixed"
