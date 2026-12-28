import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as authService from '../services/authService';
import { getGeminiKeyStatus } from '../services/geminiKeyService';
import { USE_PROTOTYPE_DATA } from '../services/apiClient';

const AuthContext = createContext(null);

function deriveInitialKeyStatus(session) {
  if (!session?.user) return null;
  if (USE_PROTOTYPE_DATA || session.user.role === 'ADMIN') {
    return {
      connected: true,
      valid: true,
      status: 'connected',
      provider: session.user.aiProvider || 'GEMINI',
      model: session.user.aiModel || null,
      baseUrl: session.user.aiBaseUrl || null,
      maskedKey: null,
      updatedAt: null,
    };
  }
  const connected = Boolean(session.user.aiKeyConnected ?? session.user.geminiKeyConnected);
  return {
    connected,
    valid: connected,
    status: connected ? 'connected' : 'not_connected',
    provider: session.user.aiProvider || 'GEMINI',
    model: session.user.aiModel || null,
    baseUrl: session.user.aiBaseUrl || null,
    maskedKey: session.user.aiKeyMasked || session.user.geminiKeyMasked || null,
    updatedAt: null,
  };
}

function isTokenStaleForLiveMode(token) {
  if (!token || USE_PROTOTYPE_DATA) return false;
  if (token.endsWith('.prototype-signature')) return true;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64));
    if (typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now()) {
      return true;
    }
  } catch {
    return true;
  }
  return false;
}

function loadValidInitialSession() {
  const stored = authService.getStoredSession();
  if (!stored) return null;
  if (isTokenStaleForLiveMode(stored.token)) {
    authService.logout();
    return null;
  }
  return stored;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => loadValidInitialSession());
  const [geminiKeyStatus, setGeminiKeyStatusState] = useState(() => deriveInitialKeyStatus(loadValidInitialSession()));
  const [geminiKeyLoading, setGeminiKeyLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const skipNextKeyFetchRef = useRef(false);

  const syncUserKeyMetadata = useCallback((status) => {
    setGeminiKeyStatusState(status);
    setSession((prev) => {
      if (!prev?.user) return prev;
      const isConnected = Boolean(status?.connected && status?.valid);
      const masked = status?.maskedKey || null;
      const updatedUser = {
        ...prev.user,
        geminiKeyConnected: isConnected,
        geminiKeyMasked: masked,
        aiKeyConnected: isConnected,
        aiKeyMasked: masked,
        aiProvider: status?.provider || prev.user.aiProvider || 'GEMINI',
        aiModel: status?.model ?? prev.user.aiModel ?? null,
        aiBaseUrl: status?.baseUrl ?? prev.user.aiBaseUrl ?? null,
      };
      try {
        window.localStorage.setItem('intellilearn_session_user', JSON.stringify(updatedUser));
      } catch {
        // Ignore storage errors
      }
      return { ...prev, user: updatedUser };
    });
  }, []);

  const refreshGeminiKeyStatus = useCallback(
    async ({ revalidate = false } = {}) => {
      if (!session?.token || !session?.user) return null;
      if (USE_PROTOTYPE_DATA || session.user.role === 'ADMIN') {
        const ready = { connected: true, valid: true, status: 'connected', maskedKey: null, updatedAt: null };
        setGeminiKeyStatusState(ready);
        return ready;
      }
      setGeminiKeyLoading(true);
      try {
        const status = await getGeminiKeyStatus({ revalidate });
        syncUserKeyMetadata(status);
        return status;
      } catch {
        return null;
      } finally {
        setGeminiKeyLoading(false);
      }
    },
    [session?.token, session?.user, syncUserKeyMetadata]
  );

  // Refresh key status metadata on mount / page reload (skip immediately after fresh login/register)
  useEffect(() => {
    if (!session?.token || !session?.user || USE_PROTOTYPE_DATA || session.user.role === 'ADMIN') {
      return;
    }
    if (skipNextKeyFetchRef.current) {
      skipNextKeyFetchRef.current = false;
      return;
    }
    refreshGeminiKeyStatus({ revalidate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token]);

  // Listen for backend AI_KEY_REQUIRED / AI_KEY_INVALID events during AI calls
  useEffect(() => {
    const handleInvalidKey = (event) => {
      const detail = event?.detail || {};
      const isInvalid =
        detail.code === 'AI_KEY_INVALID' || detail.code === 'GEMINI_KEY_INVALID';
      syncUserKeyMetadata({
        connected: false,
        valid: false,
        status: isInvalid ? 'invalid' : 'not_connected',
        maskedKey: null,
        updatedAt: null,
        message: detail.message || '',
      });
    };
    window.addEventListener('intellilearn:gemini-key-invalid', handleInvalidKey);
    const handleSessionExpired = () => {
      authService.logout();
      setSession(null);
      setGeminiKeyStatusState(null);
    };
    window.addEventListener('intellilearn:session-expired', handleSessionExpired);
    return () => {
      window.removeEventListener('intellilearn:gemini-key-invalid', handleInvalidKey);
      window.removeEventListener('intellilearn:session-expired', handleSessionExpired);
    };
  }, [syncUserKeyMetadata]);

  const login = useCallback(async (credentials) => {
    setIsSubmitting(true);
    try {
      const result = await authService.login(credentials);
      const nextSession = { token: result.token, user: result.user };
      skipNextKeyFetchRef.current = true;
      setSession(nextSession);
      setGeminiKeyStatusState(deriveInitialKeyStatus(nextSession));
      return result;
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const register = useCallback(async (payload) => {
    setIsSubmitting(true);
    try {
      const result = await authService.register(payload);
      const nextSession = { token: result.token, user: result.user };
      skipNextKeyFetchRef.current = true;
      setSession(nextSession);
      setGeminiKeyStatusState(deriveInitialKeyStatus(nextSession));
      return result;
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const requestPasswordReset = useCallback(async (email) => {
    setIsSubmitting(true);
    try {
      return await authService.requestPasswordReset({ email });
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    setSession(null);
    setGeminiKeyStatusState(null);
  }, []);

  const isGeminiKeyConnected =
    USE_PROTOTYPE_DATA ||
    session?.user?.role === 'ADMIN' ||
    Boolean(geminiKeyStatus?.connected && geminiKeyStatus?.valid);

  const value = useMemo(
    () => ({
      user: session?.user || null,
      token: session?.token || null,
      isAuthenticated: Boolean(session?.token && session?.user),
      isSubmitting,
      geminiKeyStatus,
      geminiKeyLoading,
      isGeminiKeyConnected,
      setGeminiKeyStatus: syncUserKeyMetadata,
      refreshGeminiKeyStatus,
      login,
      register,
      requestPasswordReset,
      logout,
    }),
    [
      session,
      isSubmitting,
      geminiKeyStatus,
      geminiKeyLoading,
      isGeminiKeyConnected,
      syncUserKeyMetadata,
      refreshGeminiKeyStatus,
      login,
      register,
      requestPasswordReset,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
