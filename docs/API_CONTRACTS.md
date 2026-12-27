# IntelliLearn AI — REST API Contracts

## Spring Boot Backend (`VITE_API_BASE_URL` → `/api/v1`)
Interactive Swagger UI is exposed at `/swagger-ui.html` (OpenAPI spec at `/v3/api-docs`).

| Group | Endpoint | Method | Auth | Purpose |
| :--- | :--- | :---: | :---: | :--- |
| Health | `/health` | GET | Public | Service status & Java version |
| Auth | `/auth/register` | POST | Public | Create `STUDENT` account & return JWT |
| Auth | `/auth/login` | POST | Public | Verify BCrypt credentials & return JWT |
| Auth | `/auth/forgot-password` | POST | Public | Initiate recovery flow |
| Documents | `/documents` | GET | JWT | List authenticated user's documents |
| Documents | `/documents/{id}` | GET | JWT | Fetch single owned document |
| Documents | `/documents/upload` | POST | JWT | Multipart PDF upload + FastAPI ingest |
| Documents | `/documents/{id}/reindex` | POST | JWT | Re-run OCR/FAISS indexing |
| Documents | `/documents/{id}` | DELETE | JWT | Delete DB record, disk file & FAISS index |
| Chat | `/chat/query` | POST | JWT | Proxy grounded RAG query to FastAPI |
| Chat | `/chat/conversations` | GET | JWT | List saved chat sessions |
| Chat | `/chat/conversations/{id}` | PUT / DELETE | JWT | Persist or delete conversation |
| Summaries | `/summaries/{docId}` | GET | JWT | Grounded summary (`lang`, `mode`) |
| Summaries | `/summaries/{docId}/regenerate` | POST | JWT | Force-refresh summary |
| Generators | `/generate/notes` | POST | JWT | Structured Revision Notes |
| Generators | `/generate/interview-questions` | POST | JWT | Multi-level Interview Q&A |
| Generators | `/generate/flashcards` | POST | JWT | Flashcard generation |
| Generators | `/generate/quiz` | POST | JWT | Quiz generation |
| Flashcards | `/flashcards`, `/flashcards/{id}` | GET / PATCH | JWT | Read / update learned & difficulty |
| Quizzes | `/quizzes/questions`, `/quizzes/attempts` | GET / POST | JWT | Pool filtering & attempt persistence |
| Planner | `/planner/tasks`, `/planner/tasks/{id}` | GET / POST / DELETE | JWT | Study schedule & reminders |
| Bookmarks | `/bookmarks`, `/bookmarks/{id}` | GET / POST / DELETE | JWT | Saved AI answers & summaries |
| Analytics | `/analytics/dashboard`, `/analytics/full`, `/knowledge-map`, `/notifications` | GET | JWT | Live MySQL metrics & graph |
| Admin | `/admin/stats`, `/admin/users`, `/admin/health` | GET | `ROLE_ADMIN` | Platform monitoring |

## FastAPI AI Microservice (`/api/v1`)
Interactive docs exposed at `/docs`.

- `GET /api/v1/health`
- `POST /api/v1/ingest` (PyMuPDF + Tesseract OCR + FAISS persistence)
- `DELETE /api/v1/documents/{document_id}` (FAISS index cleanup)
- `POST /api/v1/chat/query` (Thresholded multilingual RAG + page citations)
- `GET /api/v1/summaries/{document_id}` / `POST /api/v1/summaries/{document_id}/regenerate`
- `POST /api/v1/generate/flashcards`
- `POST /api/v1/generate/quiz`
- `POST /api/v1/generate/notes`
- `POST /api/v1/generate/interview-questions`
