# IntelliLearn AI

> **"Your Knowledge. Your AI. Your Future."**  
> **An Intelligent, Context-Aware and Personalized Learning Assistant**

A complete, production-style, bilingual (English / తెలుగు) AI education SaaS platform built on a decoupled React + Spring Boot + FastAPI + MySQL architecture, designed as a final-year engineering project and future IEEE publication foundation.

## Approved Architecture

- `frontend/` — React.js + Tailwind CSS + JavaScript + React Router + Lucide React + Recharts (Vite)
- `backend/` — Java 17 + Spring Boot 3 + Spring Security + JWT (JJWT) + Spring Data JPA + Maven
- `ai-service/` — Python + FastAPI + LangChain + Gemini API + PyMuPDF + Tesseract OCR + FAISS + Multilingual Embeddings
- `database/` — MySQL 8 relational schema (`schema.sql`) & development seed (`seed.sql`)

## All 8 Phases Complete

| Phase | Scope | Status |
| :--- | :--- | :--- |
| **Phase 1** | Foundation & Design System (`tokens.css`, Light/Dark, EN/తెలుగు i18n, UI primitives, `/design-system`) | Complete |
| **Phase 2** | Landing Page (`/`) & Authentication (`/login`, `/register`, `/forgot-password`, JWT guards) | Complete |
| **Phase 3** | App Shell (12-item collapsible sidebar, mobile drawer, top bar search & notifications) & Dashboard (`/app/dashboard`) | Complete |
| **Phase 4** | Document Management Library (`/app/documents` — drag-and-drop upload, live progress, embedded PDF preview, chapters drawer, filters, retry OCR, download & delete) | Complete |
| **Phase 5** | AI Study Chat (`/app/chat` — split-screen multi-doc context, streaming UI, citations drawer, history, copy/regenerate/bookmark, EN/తెలుగు responses) | Complete |
| **Phase 6** | Core AI Learning Modules (`/app/summaries`, `/app/flashcards` 3D flip + revision mode, `/app/quizzes` MCQ/TF/Blank + timer + Recharts results) | Complete |
| **Phase 7** | Advanced Modules & Settings (`/app/knowledge-map`, `/app/planner`, `/app/voice-tutor`, `/app/analytics`, `/app/bookmarks`, `/app/settings`) | Complete |
| **Phase 8** | MySQL Schema (`database/`), Spring Boot JWT Backend (`backend/`), FastAPI RAG + OCR + FAISS AI Service (`ai-service/`), & `docker-compose.yml` | Complete |

## Running Locally

### 1. Frontend (Prototype Mode — works immediately)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173/` → click **Start Learning** (or sign in via `/login` using **Fill demo credentials**).

### 2. MySQL Database

```bash
docker compose up -d
```

Or import manually into your local MySQL 8 server:
- `database/schema.sql`
- `database/seed.sql`

### 3. Python FastAPI AI Microservice (`ai-service/`)

```bash
cd ai-service
python -m venv .venv
.venv\Scripts\activate      # Windows
pip install -r requirements.txt
copy .env.example .env      # Add your GEMINI_API_KEY
uvicorn app.main:app --reload --port 8000
```

Health check: `http://localhost:8000/api/v1/health`

### 4. Spring Boot Backend (`backend/`)

```bash
cd backend
mvn spring-boot:run
```

Health check: `http://localhost:8080/api/v1/health`

### 5. Switch Frontend to Live APIs

In `frontend/.env`, change:

```env
VITE_USE_PROTOTYPE_DATA=false
VITE_API_BASE_URL=http://localhost:8080/api/v1
VITE_AI_SERVICE_URL=http://localhost:8000/api/v1
```

## Notes
- **EN / తెలుగు i18n parity:** `631 / 631` matching keys across `en.js` and `te.js`.
- **Tesseract OCR:** Install Tesseract on your OS (optionally with `tel.traineddata` for Telugu scanned handwritten notes) and set `TESSERACT_CMD` if not on `PATH`.
- **Production secrets:** Always override `JWT_SECRET`, `DB_PASSWORD`, and `GEMINI_API_KEY` via environment variables before deployment.
