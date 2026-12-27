import { apiRequest, USE_PROTOTYPE_DATA } from './apiClient';

/**
 * Static provider catalog used as immediate UI metadata (kept in sync with
 * FastAPI /api/v1/keys/providers). Never contains secrets.
 */
export const AI_PROVIDER_CATALOG = [
  {
    id: 'GEMINI',
    label: 'Google Gemini',
    defaultModel: 'gemini-3.1-flash-lite',
    suggestedModels: ['gemini-3.1-flash-lite', 'gemini-2.5-flash', 'gemini-2.5-pro'],
    docsUrl: 'https://aistudio.google.com/app/apikey',
    docsLabel: 'aistudio.google.com/app/apikey',
    keyPrefixHint: 'AIza',
    requiresBaseUrl: false,
  },
  {
    id: 'OPENAI',
    label: 'OpenAI',
    defaultModel: 'gpt-4o-mini',
    suggestedModels: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini'],
    docsUrl: 'https://platform.openai.com/api-keys',
    docsLabel: 'platform.openai.com/api-keys',
    keyPrefixHint: 'sk-',
    requiresBaseUrl: false,
  },
  {
    id: 'GROQ',
    label: 'Groq',
    defaultModel: 'llama-3.3-70b-versatile',
    suggestedModels: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'mixtral-8x7b-32768'],
    docsUrl: 'https://console.groq.com/keys',
    docsLabel: 'console.groq.com/keys',
    keyPrefixHint: 'gsk_',
    requiresBaseUrl: false,
  },
  {
    id: 'ANTHROPIC',
    label: 'Anthropic Claude',
    defaultModel: 'claude-3-5-sonnet-latest',
    suggestedModels: ['claude-3-5-haiku-latest', 'claude-3-5-sonnet-latest'],
    docsUrl: 'https://console.anthropic.com/settings/keys',
    docsLabel: 'console.anthropic.com/settings/keys',
    keyPrefixHint: 'sk-ant-',
    requiresBaseUrl: false,
  },
  {
    id: 'CUSTOM',
    label: 'Custom OpenAI-Compatible API',
    defaultModel: '',
    suggestedModels: [],
    docsUrl: '',
    docsLabel: '',
    keyPrefixHint: '',
    requiresBaseUrl: true,
  },
];

export function getProviderMeta(providerId) {
  const id = String(providerId || 'GEMINI').toUpperCase();
  return AI_PROVIDER_CATALOG.find((p) => p.id === id) || AI_PROVIDER_CATALOG[0];
}

/**
 * UX-only prefix detection. Backend/FastAPI always validates the key.
 */
export function detectProviderFromKey(rawKey) {
  const clean = String(rawKey || '').trim();
  if (!clean) return null;
  if (clean.startsWith('AIza')) return 'GEMINI';
  if (clean.startsWith('sk-ant-')) return 'ANTHROPIC';
  if (clean.startsWith('gsk_')) return 'GROQ';
  if (clean.startsWith('sk-or-')) return 'CUSTOM';
  if (clean.startsWith('sk-')) return 'OPENAI';
  return null;
}

export async function getAiProviders() {
  if (USE_PROTOTYPE_DATA) {
    return AI_PROVIDER_CATALOG;
  }
  try {
    const res = await apiRequest('/users/me/ai-key/providers');
    if (Array.isArray(res?.providers) && res.providers.length > 0) {
      return res.providers.map((remote) => {
        const local = getProviderMeta(remote.id);
        return { ...local, ...remote };
      });
    }
  } catch {
    // Fall back to static UI metadata if unreachable
  }
  return AI_PROVIDER_CATALOG;
}

/**
 * Per-student multi-provider AI API key management service.
 * Never persists API keys in localStorage, sessionStorage, cookies, or logs.
 */
export async function getGeminiKeyStatus({ revalidate = false } = {}) {
  if (USE_PROTOTYPE_DATA) {
    return {
      connected: true,
      valid: true,
      status: 'connected',
      provider: 'GEMINI',
      model: 'gemini-3.1-flash-lite',
      baseUrl: null,
      maskedKey: null,
      updatedAt: null,
      message: 'Prototype mode active.',
    };
  }
  const suffix = revalidate ? '?revalidate=true' : '';
  return apiRequest(`/users/me/ai-key${suffix}`);
}

export async function validateAiApiKey({ provider = 'GEMINI', apiKey, model = '', baseUrl = '' }) {
  return apiRequest('/users/me/ai-key/validate', {
    method: 'POST',
    body: {
      provider: String(provider || 'GEMINI').trim().toUpperCase(),
      apiKey: String(apiKey || '').trim(),
      model: String(model || '').trim(),
      baseUrl: String(baseUrl || '').trim(),
    },
  });
}

export async function saveAiApiKey({ provider = 'GEMINI', apiKey, model = '', baseUrl = '' }) {
  return apiRequest('/users/me/ai-key', {
    method: 'PUT',
    body: {
      provider: String(provider || 'GEMINI').trim().toUpperCase(),
      apiKey: String(apiKey || '').trim(),
      model: String(model || '').trim(),
      baseUrl: String(baseUrl || '').trim(),
    },
  });
}

export async function removeGeminiApiKey() {
  return apiRequest('/users/me/ai-key', {
    method: 'DELETE',
  });
}

// Backward-compatible Gemini helpers
export async function validateGeminiApiKey(apiKey) {
  return validateAiApiKey({ provider: 'GEMINI', apiKey });
}

export async function saveGeminiApiKey(apiKey) {
  return saveAiApiKey({ provider: 'GEMINI', apiKey });
}
