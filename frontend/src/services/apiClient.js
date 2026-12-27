/**
 * Central API client & prototype-vs-live mode switch.
 * Flip VITE_USE_PROTOTYPE_DATA=false in .env when Spring Boot + FastAPI are connected (Phase 8).
 */

export const USE_PROTOTYPE_DATA =
  import.meta.env.VITE_USE_PROTOTYPE_DATA !== 'false';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

export const AI_SERVICE_URL =
  import.meta.env.VITE_AI_SERVICE_URL || 'http://localhost:8000/api/v1';

const TOKEN_STORAGE_KEY = 'intellilearn_jwt';

export function getAuthToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  try {
    if (token) window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export async function simulateLatency(ms = 220) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export async function apiRequest(endpoint, { method = 'GET', body, headers = {}, baseUrl = API_BASE_URL } = {}) {
  const token = getAuthToken();
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  let response;
  try {
    response = await fetch(`${baseUrl}${endpoint}`, {
      method,
      headers: {
        ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      ...(body !== undefined ? { body: isFormData ? body : JSON.stringify(body) } : {}),
    });
  } catch {
    const error = new Error(`Backend unreachable at ${baseUrl}`);
    error.code = 'BACKEND_UNREACHABLE';
    throw error;
  }

  if (!response.ok) {
    const errorPayload = await response.json().catch(() => ({}));
    const error = new Error(errorPayload.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.code = errorPayload.code || error.code;
    error.payload = errorPayload;
    if (typeof window !== 'undefined') {
      const code = errorPayload.code;
      if (
        code === 'AI_KEY_REQUIRED' ||
        code === 'AI_KEY_INVALID' ||
        code === 'GEMINI_KEY_REQUIRED' ||
        code === 'GEMINI_KEY_INVALID'
      ) {
        window.dispatchEvent(
          new CustomEvent('intellilearn:gemini-key-invalid', { detail: errorPayload })
        );
      } else if (
        token &&
        !endpoint.startsWith('/auth/') &&
        (response.status === 401 ||
          (response.status === 403 && !errorPayload.message && !errorPayload.code))
      ) {
        window.dispatchEvent(new CustomEvent('intellilearn:session-expired'));
      }
    }
    throw error;
  }

  return response.status === 204 ? null : response.json();
}
