# IntelliLearn AI — Public Deployment Guide

Target architecture:
`Public Internet → Vercel (React) → Render/Railway (Spring Boot) → Render/Railway (FastAPI + Persistent Disk) → Gemini API`  
`Spring Boot → Managed MySQL (Railway / Aiven / PlanetScale)`

## 1. Managed MySQL Database
1. Provision a MySQL 8 instance (e.g., Railway MySQL or Aiven for MySQL).
2. Import `database/schema.sql` once.
3. Note `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD`.

## 2. Deploy FastAPI AI Service (`ai-service/`)
1. Create a Docker Web Service pointing to root directory `ai-service` (`ai-service/Dockerfile` installs Tesseract `eng+tel` automatically).
2. Attach a **Persistent Disk** mounted at `/data/faiss_indexes`.
3. Set environment variables:
   - `GEMINI_API_KEY=<your-server-only-key>`
   - `GEMINI_MODEL=gemini-3.1-flash-lite`
   - `EMBEDDING_MODEL=sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2`
   - `FAISS_INDEX_DIR=/data/faiss_indexes`
   - `ALLOWED_ORIGINS=https://your-backend-url,https://your-frontend.vercel.app`
4. Verify health: `https://your-ai-service/api/v1/health`.

## 3. Deploy Spring Boot Backend (`backend/`)
1. Create a Docker Web Service pointing to root directory `backend`.
2. Attach a **Persistent Disk** mounted at `/data/uploads` (or swap storage to S3/Cloudflare R2 for multi-instance scaling).
3. Set environment variables:
   - `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`
   - `JWT_SECRET=<random-32+-char-secret>`
   - `AI_SERVICE_URL=https://your-ai-service/api/v1`
   - `CORS_ORIGINS=https://your-frontend.vercel.app`
   - `UPLOAD_DIR=/data/uploads`
4. Verify health: `https://your-backend-url/api/v1/health` and Swagger UI at `/swagger-ui.html`.

## 4. Deploy React Frontend (`frontend/` on Vercel)
1. Import your GitHub repository into Vercel with Root Directory = `frontend` (`vercel.json` handles SPA routing).
2. Set environment variables:
   - `VITE_USE_PROTOTYPE_DATA=false`
   - `VITE_API_BASE_URL=https://your-backend-url/api/v1`
   - `VITE_AI_SERVICE_URL=https://your-ai-service/api/v1`
3. Deploy and verify registration, login, PDF upload, chat citations, and EN/తెలుగు switching from the public HTTPS URL.

> Never commit `.env` files, real `GEMINI_API_KEY`, `JWT_SECRET`, or database passwords to Git.
