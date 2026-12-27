FROM python:3.12-slim

ARG REQ_FILE=requirements.prod.txt

RUN apt-get update && apt-get install -y --no-install-recommends \
    tesseract-ocr \
    tesseract-ocr-eng \
    tesseract-ocr-tel \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY requirements.txt requirements.prod.txt ./
RUN pip install --no-cache-dir -r "${REQ_FILE}"

COPY app ./app
RUN mkdir -p /data/faiss_indexes
ENV FAISS_INDEX_DIR=/data/faiss_indexes
ENV PORT=8000
EXPOSE 8000
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
