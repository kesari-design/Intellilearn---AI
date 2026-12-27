FROM python:3.12-slim

# Default keeps lean Gemini-embedding image for 512 MB hosts (e.g., Render Free).
# Pass --build-arg REQ_FILE=requirements.txt (used in docker-compose.prod.yml on Oracle ARM64 12 GB VM)
# to install full CPU-only PyTorch + Hugging Face sentence-transformers.
ARG REQ_FILE=requirements.prod.txt

RUN apt-get update && apt-get install -y --no-install-recommends \
    tesseract-ocr \
    tesseract-ocr-eng \
    tesseract-ocr-tel \
    libgomp1 \
    curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY requirements.txt requirements.prod.txt ./

# On Linux ARM64 (aarch64) and x86_64, install CPU-only PyTorch first when using full requirements.txt
# so pip avoids bloated CUDA wheels and installs the ~150-250 MB ARM64 CPU wheel cleanly.
RUN if [ "${REQ_FILE}" = "requirements.txt" ]; then \
        pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu; \
    fi \
    && pip install --no-cache-dir -r "${REQ_FILE}"

COPY app ./app
RUN mkdir -p /data/faiss_indexes /data/hf_cache
ENV FAISS_INDEX_DIR=/data/faiss_indexes
ENV HF_HOME=/data/hf_cache
ENV PORT=8000
EXPOSE 8000
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
