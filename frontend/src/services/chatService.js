import { apiRequest, simulateLatency, USE_PROTOTYPE_DATA } from './apiClient';
import {
  prototypeResponseTemplates,
  sampleConversations,
  suggestedQuestionsByLang,
} from '../data/prototype/sampleConversations';

const CONVERSATIONS_KEY = 'intellilearn_proto_conversations';
const BOOKMARKS_KEY = 'intellilearn_proto_bookmarks';

function readConversations() {
  try {
    const raw = window.localStorage.getItem(CONVERSATIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  const initial = sampleConversations.map((c) => ({ ...c, messages: c.messages.map((m) => ({ ...m })) }));
  writeConversations(initial);
  return initial;
}

function writeConversations(items) {
  try {
    window.localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(items));
  } catch {
    // Ignore quota errors
  }
}

export function getSuggestedQuestions(lang = 'en') {
  return suggestedQuestionsByLang[lang] || suggestedQuestionsByLang.en;
}

export async function listConversations() {
  if (USE_PROTOTYPE_DATA) {
    await simulateLatency(120);
    return readConversations().sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }
  return apiRequest('/chat/conversations');
}

export async function saveConversation(conversation) {
  if (USE_PROTOTYPE_DATA) {
    const current = readConversations();
    const exists = current.some((c) => c.id === conversation.id);
    const updated = exists
      ? current.map((c) => (c.id === conversation.id ? conversation : c))
      : [conversation, ...current];
    writeConversations(updated);
    return conversation;
  }
  return apiRequest(`/chat/conversations/${conversation.id}`, {
    method: 'PUT',
    body: conversation,
  });
}

export async function deleteConversation(conversationId) {
  if (USE_PROTOTYPE_DATA) {
    await simulateLatency(100);
    const next = readConversations().filter((c) => c.id !== conversationId);
    writeConversations(next);
    return { deletedId: conversationId };
  }
  return apiRequest(`/chat/conversations/${conversationId}`, { method: 'DELETE' });
}

function selectTemplateKey(prompt = '') {
  const q = prompt.toLowerCase();
  if (q.includes('backprop') || q.includes('gradient') || q.includes('బ్యాక్')) return 'backprop';
  if (q.includes('attention') || q.includes('transformer') || q.includes('అటెన్షన్')) return 'attention';
  if (q.includes('lru') || q.includes('clock') || q.includes('paging') || q.includes('పేజ్')) return 'paging';
  if (q.includes('3nf') || q.includes('bcnf') || q.includes('normal')) return 'dbms';
  return 'default';
}

function buildCitations(selectedDocs = [], key = 'default') {
  if (selectedDocs.length === 0) return [];
  const primary = selectedDocs[0];
  const secondary = selectedDocs[1];
  const primaryChapter = primary.chapters?.[1] || primary.chapters?.[0];

  const pageFromRange = (range = '1–10') => {
    const match = String(range).match(/\d+/);
    return match ? Number(match[0]) + 4 : 12;
  };

  const result = [
    {
      id: `cit-${Date.now()}-1`,
      docId: primary.id,
      docTitle: primary.title,
      page:
        key === 'backprop'
          ? 24
          : key === 'paging'
            ? 53
            : key === 'attention'
              ? 67
              : pageFromRange(primaryChapter?.pages),
      chapter: primaryChapter?.title ? `Ch ${primary.chapters.indexOf(primaryChapter) + 1}` : 'Ch 1',
      excerpt: primary.excerpt || `Grounded context retrieved from ${primary.title}.`,
    },
  ];

  if (secondary) {
    const secCh = secondary.chapters?.[0];
    result.push({
      id: `cit-${Date.now()}-2`,
      docId: secondary.id,
      docTitle: secondary.title,
      page: pageFromRange(secCh?.pages),
      chapter: 'Ch 1',
      excerpt: secondary.excerpt || `Supporting reference from ${secondary.title}.`,
    });
  }

  return result;
}

function buildFollowUps(lang = 'en', key = 'default') {
  if (lang === 'te') {
    if (key === 'backprop') {
      return [
        'బ్యాచ్ నార్మలైజేషన్ శిక్షణను ఎలా స్థిరపరుస్తుంది?',
        'ReLU మరియు Sigmoid మధ్య తేడాను చూపండి.',
      ];
    }
    return [
      'దీనిపై 3 పరీక్షా పాయింట్లు ఇవ్వండి.',
      'ఈ అంశం నుండి 2 ఫ్లాష్‌కార్డులు సూచించండి.',
    ];
  }

  if (key === 'backprop') {
    return [
      'How does Adam optimizer improve on vanilla SGD?',
      'Generate a quick exam note on vanishing gradients.',
    ];
  }
  if (key === 'paging') {
    return [
      'Compare FIFO vs LRU with Belady’s anomaly.',
      'Summarize demand paging steps for exams.',
    ];
  }
  return [
    'Give me 3 concise exam bullet points for this.',
    'Explain this with a simple real-world analogy.',
  ];
}

/**
 * Streams a grounded AI response token-by-token (prototype simulation locally,
 * ready for FastAPI SSE / WebSocket stream in Phase 8).
 */
export async function streamChatResponse({
  prompt,
  selectedDocs,
  language = 'en',
  signal,
  onChunk,
}) {
  if (USE_PROTOTYPE_DATA) {
    const key = selectTemplateKey(prompt);
    const dict = prototypeResponseTemplates[language] || prototypeResponseTemplates.en;
    const fullText = dict[key] || dict.default;
    const words = fullText.split(/(\s+)/);

    await simulateLatency(320);
    let assembled = '';
    for (let i = 0; i < words.length; i += 1) {
      if (signal?.aborted) break;
      assembled += words[i];
      onChunk?.(assembled);
      await simulateLatency(22);
    }

    return {
      content: assembled.trim() || fullText,
      citations: buildCitations(selectedDocs, key),
      followUps: buildFollowUps(language, key),
      language,
    };
  }

  return apiRequest('/chat/query', {
    method: 'POST',
    body: {
      query: prompt,
      documentIds: selectedDocs.map((d) => d.id),
      language,
    },
  });
}

/* Shared bookmark helpers (prototype localStorage + live Spring Boot API) */
export function readBookmarks() {
  try {
    const raw = window.localStorage.getItem(BOOKMARKS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function toggleBookmarkItem(item) {
  const current = readBookmarks();
  const exists = current.some((b) => b.id === item.id);
  const next = exists ? current.filter((b) => b.id !== item.id) : [item, ...current];
  try {
    window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  if (!USE_PROTOTYPE_DATA) {
    const op = exists
      ? apiRequest(`/bookmarks/${item.id}`, { method: 'DELETE' })
      : apiRequest('/bookmarks', { method: 'POST', body: item });
    op.catch(() => {});
  }
  return { saved: !exists, items: next };
}

export async function listBookmarks() {
  if (USE_PROTOTYPE_DATA) {
    return readBookmarks();
  }
  return apiRequest('/bookmarks');
}

export async function deleteBookmark(bookmarkId) {
  if (USE_PROTOTYPE_DATA) {
    const next = readBookmarks().filter((b) => b.id !== bookmarkId);
    try {
      window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    return { deletedId: bookmarkId, items: next };
  }
  await apiRequest(`/bookmarks/${bookmarkId}`, { method: 'DELETE' });
  return { deletedId: bookmarkId };
}
