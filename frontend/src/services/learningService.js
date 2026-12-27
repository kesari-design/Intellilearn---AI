import { apiRequest, simulateLatency, USE_PROTOTYPE_DATA } from './apiClient';
import { sampleSummaries } from '../data/prototype/sampleSummaries';
import { sampleFlashcards } from '../data/prototype/sampleFlashcards';
import { sampleQuizQuestions } from '../data/prototype/sampleQuizzes';

const FLASHCARDS_KEY = 'intellilearn_proto_flashcards';
const QUIZ_HISTORY_KEY = 'intellilearn_proto_quiz_history';

function readFlashcardsStore() {
  try {
    const raw = window.localStorage.getItem(FLASHCARDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  const initial = sampleFlashcards.map((c) => ({ ...c }));
  writeFlashcardsStore(initial);
  return initial;
}

function writeFlashcardsStore(cards) {
  try {
    window.localStorage.setItem(FLASHCARDS_KEY, JSON.stringify(cards));
  } catch {
    // Ignore storage errors
  }
}

/* ---------- Summaries (with in-memory cache + in-flight deduplication) ---------- */
const summaryCache = new Map();
const summaryInFlight = new Map();

function summaryCacheKey(documentId, lang = 'en', mode = 'short') {
  return `${String(documentId)}:${String(lang).toLowerCase()}:${String(mode).toLowerCase()}`;
}

export function clearSummaryCache(documentId) {
  if (!documentId) {
    summaryCache.clear();
    return;
  }
  const prefix = `${String(documentId)}:`;
  for (const key of summaryCache.keys()) {
    if (key.startsWith(prefix)) summaryCache.delete(key);
  }
}

function stripMarkdownTokens(text = '') {
  return String(text || '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#+\s*/, '')
    .trim();
}

function parsePointsFromText(content = '') {
  return String(content || '')
    .split('\n')
    .map((line) => line.replace(/^\s*([-*•]|\d+[.)])\s*/, '').trim())
    .map(stripMarkdownTokens)
    .filter((line) => line.length > 0 && !/^(key takeaways|important points)\s*:?$/i.test(line));
}

function parseExamNotesFromText(content = '') {
  const lines = String(content || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const terms = [];
  const questions = [];
  let section = 'terms';

  for (const rawLine of lines) {
    const clean = stripMarkdownTokens(rawLine.replace(/^\s*([-*•]|\d+[.)])\s*/, ''));
    if (!clean) continue;

    if (/likely\s+exam\s+questions|exam\s+questions|practice\s+questions|ప్రశ్నలు/i.test(clean)) {
      section = 'questions';
      continue;
    }
    if (/^(key\s+terms|definitions|formulas|core\s+concepts|high-yield|key\s+concepts|ముఖ్య\s+పదాలు)/i.test(clean) && clean.endsWith(':')) {
      section = 'terms';
      continue;
    }
    if (/^(key\s+terms|definitions|formulas|core\s+concepts|high-yield\s+definitions)/i.test(clean) && !clean.includes(': ')) {
      section = 'terms';
      continue;
    }

    if (section === 'questions' || clean.endsWith('?')) {
      questions.push(clean);
      continue;
    }

    const colonIdx = clean.indexOf(':');
    if (colonIdx > 1 && colonIdx < 90) {
      const term = clean.slice(0, colonIdx).trim();
      const detail = clean.slice(colonIdx + 1).trim();
      if (term && detail) {
        terms.push({ term, detail });
        continue;
      }
    }

    terms.push({ term: `Point ${terms.length + 1}`, detail: clean });
  }

  return { terms, questions };
}

function normalizeLiveSummary(rawPayload, documentId, lang = 'en', mode = 'short') {
  const payload = typeof rawPayload === 'string' ? JSON.parse(rawPayload) : rawPayload || {};
  if (payload.short && payload.detailed && payload.importantPoints) {
    return payload;
  }
  const content = String(payload.content || '').trim();
  const citations = Array.isArray(payload.citations) ? payload.citations : [];

  const structuredPoints = Array.isArray(payload.points)
    ? payload.points.map(stripMarkdownTokens).filter(Boolean)
    : [];
  const parsedPoints =
    structuredPoints.length > 0 ? structuredPoints : parsePointsFromText(content);

  const rawExam = payload.examNotes;
  const hasStructuredExam =
    rawExam &&
    ((Array.isArray(rawExam.terms) && rawExam.terms.length > 0) ||
      (Array.isArray(rawExam.questions) && rawExam.questions.length > 0));
  const examNotes = hasStructuredExam
    ? {
        terms: Array.isArray(rawExam.terms)
          ? rawExam.terms
              .map((tm) => ({
                term: stripMarkdownTokens(tm?.term || ''),
                detail: stripMarkdownTokens(tm?.detail || ''),
              }))
              .filter((tm) => tm.term && tm.detail)
          : [],
        questions: Array.isArray(rawExam.questions)
          ? rawExam.questions.map(stripMarkdownTokens).filter(Boolean)
          : [],
      }
    : mode === 'exam'
      ? parseExamNotesFromText(content)
      : { terms: [], questions: [] };

  return {
    documentId,
    title: citations[0]?.docTitle || 'Study Document',
    isLive: true,
    mode,
    language: payload.language || lang,
    rawContent: content,
    citations,
    sufficientContext: payload.sufficientContext !== false,
    short: { en: content, te: content },
    detailed: { en: content, te: content },
    chapters: citations.map((c, idx) => ({
      id: c.id || `cit-${idx}`,
      title: c.docTitle || `Section ${idx + 1}`,
      pages: String(c.page ?? 1),
      summary: { en: c.excerpt || content, te: c.excerpt || content },
    })),
    importantPoints: {
      en: parsedPoints,
      te: parsedPoints,
    },
    examNotes,
  };
}

export async function getSummaryForDocument(documentId, { lang = 'en', mode = 'short' } = {}) {
  if (USE_PROTOTYPE_DATA) {
    await simulateLatency(220);
    if (sampleSummaries[documentId]) {
      return { ...sampleSummaries[documentId] };
    }
    return {
      documentId,
      ...sampleSummaries['doc-dl-01'],
      isFallback: true,
    };
  }
  const key = summaryCacheKey(documentId, lang, mode);
  if (summaryCache.has(key)) {
    return summaryCache.get(key);
  }
  if (summaryInFlight.has(key)) {
    return summaryInFlight.get(key);
  }

  const params = new URLSearchParams({ lang, mode });
  const promise = apiRequest(`/summaries/${documentId}?${params.toString()}`)
    .then((raw) => {
      const normalized = normalizeLiveSummary(raw, documentId, lang, mode);
      if (normalized.sufficientContext) {
        summaryCache.set(key, normalized);
      }
      return normalized;
    })
    .finally(() => {
      summaryInFlight.delete(key);
    });

  summaryInFlight.set(key, promise);
  return promise;
}

export async function regenerateSummary(documentId, { lang = 'en', mode = 'short' } = {}) {
  if (USE_PROTOTYPE_DATA) {
    await simulateLatency(480);
    return sampleSummaries[documentId] || sampleSummaries['doc-dl-01'];
  }
  const key = summaryCacheKey(documentId, lang, mode);
  summaryCache.delete(key);
  const params = new URLSearchParams({ lang, mode });
  const raw = await apiRequest(`/summaries/${documentId}/regenerate?${params.toString()}`, {
    method: 'POST',
  });
  const normalized = normalizeLiveSummary(raw, documentId, lang, mode);
  if (normalized.sufficientContext) {
    summaryCache.set(key, normalized);
  }
  return normalized;
}

/* ---------- Flashcards ---------- */
export async function listFlashcards() {
  if (USE_PROTOTYPE_DATA) {
    await simulateLatency(160);
    return readFlashcardsStore();
  }
  return apiRequest('/flashcards');
}

export async function updateFlashcard(cardId, patch) {
  if (USE_PROTOTYPE_DATA) {
    const current = readFlashcardsStore();
    const updated = current.map((card) => (card.id === cardId ? { ...card, ...patch } : card));
    writeFlashcardsStore(updated);
    return updated.find((card) => card.id === cardId) || null;
  }
  return apiRequest(`/flashcards/${cardId}`, { method: 'PATCH', body: patch });
}

export function resetPrototypeFlashcards() {
  const initial = sampleFlashcards.map((c) => ({ ...c }));
  writeFlashcardsStore(initial);
  return initial;
}

export async function generateFlashcards({ documentId, count = 5, language = 'en' }) {
  if (USE_PROTOTYPE_DATA) {
    return readFlashcardsStore();
  }
  return apiRequest('/flashcards/generate', {
    method: 'POST',
    body: { documentId, count, language },
  });
}

export async function generateQuizQuestions({ documentId, count = 5, difficulty = 'mixed', language = 'en' }) {
  if (USE_PROTOTYPE_DATA) {
    return sampleQuizQuestions;
  }
  return apiRequest('/quizzes/generate', {
    method: 'POST',
    body: { documentId, count, difficulty, language },
  });
}

/* ---------- Quiz Center ---------- */
export async function listQuizQuestions({ documentId = 'all', difficulty = 'all', type = 'all' } = {}) {
  if (USE_PROTOTYPE_DATA) {
    await simulateLatency(180);
    return sampleQuizQuestions.filter((q) => {
      if (documentId !== 'all' && q.documentId !== documentId) return false;
      if (difficulty !== 'all' && q.difficulty !== difficulty) return false;
      if (type !== 'all' && q.type !== type) return false;
      return true;
    });
  }
  const params = new URLSearchParams({ documentId, difficulty, type });
  return apiRequest(`/quizzes/questions?${params.toString()}`);
}

export function recordQuizAttempt(attempt) {
  if (!USE_PROTOTYPE_DATA) {
    apiRequest('/quizzes/attempts', { method: 'POST', body: attempt }).catch(() => {});
  }
  try {
    const raw = window.localStorage.getItem(QUIZ_HISTORY_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const next = [attempt, ...list].slice(0, 20);
    window.localStorage.setItem(QUIZ_HISTORY_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

export async function listQuizAttempts() {
  if (USE_PROTOTYPE_DATA) return getQuizHistory();
  return apiRequest('/quizzes/attempts');
}

export function getQuizHistory() {
  try {
    const raw = window.localStorage.getItem(QUIZ_HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/* ---------- Revision Notes & Interview Preparation ---------- */
export async function generateRevisionNotes({ documentId, docTitle, language = 'en' }) {
  if (USE_PROTOTYPE_DATA) {
    await simulateLatency(350);
    return {
      content: `## Key Definitions\n- Core principle drawn from **${docTitle}** with grounded page citations (p. 1).\n\n## Core Concepts & Facts\n- Breaks complex mechanisms into verifiable, exam-focused points.\n- Connects theoretical assumptions with practical trade-offs.\n\n## Quick Revision Checklist\n- Review definitions, assumptions, and diagrams from key chapters.\n- Verify page references inside AI Study Chat.`,
      citations: [{ id: 'cit-rn-1', docId: String(documentId), docTitle, page: 1, excerpt: 'Prototype mode revision notes.' }],
      language,
      sufficientContext: true,
    };
  }
  const raw = await apiRequest('/generate/notes', {
    method: 'POST',
    body: { documentId, docTitle, language, mode: 'notes' },
  });
  return typeof raw === 'string' ? JSON.parse(raw) : raw;
}

export async function generateInterviewQuestions({
  documentId,
  docTitle,
  language = 'en',
  difficulty = 'mixed',
  count = 6,
}) {
  if (USE_PROTOTYPE_DATA) {
    await simulateLatency(380);
    return {
      content: `### 1. [Basic · Conceptual] Define the core objective covered in ${docTitle}.\n**Model Answer:** Summarizes the foundational problem and motivation grounded in your PDF (p. 1).\n\n### 2. [Intermediate · Technical] Explain the key workflow and trade-offs.\n**Model Answer:** Walks through each stage and compares baseline vs improved strategies.\n\n### 3. [Advanced · Conceptual] What limitations remain and how can they be addressed?\n**Model Answer:** Highlights assumptions, scaling bottlenecks, and evaluation criteria.`,
      citations: [{ id: 'cit-ip-1', docId: String(documentId), docTitle, page: 1, excerpt: 'Prototype mode interview set.' }],
      language,
      sufficientContext: true,
    };
  }
  const raw = await apiRequest('/generate/interview-questions', {
    method: 'POST',
    body: { documentId, docTitle, language, difficulty, count },
  });
  return typeof raw === 'string' ? JSON.parse(raw) : raw;
}
