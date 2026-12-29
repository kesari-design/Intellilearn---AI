from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.1-flash-lite"
    embedding_model: str = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
    embedding_provider: str = "auto"  # "auto" | "huggingface" | "gemini"
    gemini_embedding_model: str = "models/gemini-embedding-001"
    faiss_index_dir: str = "./faiss_indexes"
    tesseract_cmd: str = ""
    allowed_origins: str = "http://localhost:5173,http://localhost:5174,http://localhost:8080"
    # L2 distance threshold on normalized embeddings (lower = more similar; ~1.25 ≈ cosine 0.22)
    similarity_threshold: float = 1.35
    default_top_k: int = 4
    # Optional shared secret between Spring Boot and FastAPI (enforced when non-empty in production)
    internal_api_token: str = ""
    # Optional persistent Supabase Storage (private bucket) for FAISS index archives on ephemeral hosts
    supabase_url: str = ""
    supabase_service_role_key: str = ""
    supabase_bucket: str = "intellilearn-files"

    class Config:
        env_file = ".env"
        extra = "ignore"

    def has_valid_gemini_key(self) -> bool:
        key = (self.gemini_api_key or "").strip()
        return bool(key) and key != "your-gemini-api-key-here"


settings = Settings()
