# AGENTS.md — IntelliLearn AI

> **"Your Knowledge. Your AI. Your Future."**  
> **Project Title:** An Intelligent, Context-Aware and Personalized Learning Assistant

## 1. Approved Architecture & Fixed Technology Stack

Do **not** replace, remove, or add unapproved core frameworks without explicit user approval.

- **Frontend (`frontend/`):** React.js (JavaScript ES2022+), Tailwind CSS, React Router, Lucide React, Recharts (built with Vite).
- **Backend (`backend/`):** Java 17, Spring Boot, Spring Security, JWT Authentication, Spring Data JPA, Maven.
- **AI Microservice (`ai-service/`):** Python, FastAPI, LangChain, Gemini API, PyMuPDF, Tesseract OCR, FAISS, Multilingual Embeddings.
- **Database (`database/`):** MySQL.

## 2. Design System Rules

- Aesthetic: Premium, calm commercial AI SaaS inspired by Linear, Notion, Perplexity, and ChatGPT — never copy branding or layouts.
- Always consume semantic tokens from `frontend/src/styles/tokens.css` (mapped in `tailwind.config.js`), never hardcode hex colors inside components.
- Palette:
  - Primary: Deep Indigo (`#4338CA` light / `#6366F1` dark)
  - Secondary: Electric Blue (`#2563EB` light / `#3B82F6` dark)
  - Accent: Soft Violet (`#7C3AED` light / `#A78BFA` dark)
  - Canvas: Clean Off-white (`#F8F9FC` light) / Deep Navy (`#0B1120` dark)
- Restraint: Use gradients sparingly (logo mark, primary hero accent, subtle featured AI pill). Avoid excessive glassmorphism or visual noise.
- Support both Light Mode and Dark Mode across every screen and chart.

## 3. Bilingual (English / Telugu) Convention

- Every user-facing string (nav items, headings, labels, buttons, placeholders, validation errors, empty/error states, toasts) **must** live in both `frontend/src/i18n/en.js` and `frontend/src/i18n/te.js` with matching nested keys.
- Use `useLanguage()` (`const { t, lang, setLang } = useLanguage()`) — never hardcode display text inline.
- Load and apply `Noto Sans Telugu` when `lang === 'te'`.

## 4. Data Boundary (Prototype vs. Live API)

- Never embed mock arrays inside UI components or pages.
- Prototype fixtures live strictly inside `frontend/src/data/prototype/`.
- All pages and components communicate strictly through `frontend/src/services/*`.
- Controlled via `VITE_USE_PROTOTYPE_DATA=true|false` in `.env`.
- Every data-driven view must handle `loading`, `empty`, `error` (with retry), and `success` states.
- Clearly surface prototype/demo mode when `VITE_USE_PROTOTYPE_DATA=true`.

## 5. Code Quality & Modularity

- One focused responsibility per file. Keep components reusable and readable.
- Never put the entire app in one file.
- Include keyboard accessibility, focus-visible rings, semantic HTML landmarks, and responsive breakpoints (`375px` mobile through `1440px+` desktop).
- Follow phased delivery: build → run → verify responsiveness & interactions → fix errors → walkthrough → wait for approval before next phase.
