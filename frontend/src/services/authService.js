import {
  apiRequest,
  getAuthToken,
  setAuthToken,
  simulateLatency,
  USE_PROTOTYPE_DATA,
} from './apiClient';
import { demoStudentAccount } from '../data/prototype/sampleLanding';

const USERS_KEY = 'intellilearn_proto_users';
const SESSION_USER_KEY = 'intellilearn_session_user';

function readProtoUsers() {
  try {
    const raw = window.localStorage.getItem(USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeProtoUsers(users) {
  try {
    window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch {
    // Ignore quota errors
  }
}

function buildMockJwt(user) {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT', mode: 'prototype' }));
  const payload = btoa(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      name: user.fullName,
      role: user.role,
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24,
    })
  );
  return `${header}.${payload}.prototype-signature`;
}

function persistSession(token, user) {
  setAuthToken(token);
  try {
    if (user) window.localStorage.setItem(SESSION_USER_KEY, JSON.stringify(user));
    else window.localStorage.removeItem(SESSION_USER_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getStoredSession() {
  const token = getAuthToken();
  if (!token) return null;
  try {
    const raw = window.localStorage.getItem(SESSION_USER_KEY);
    if (!raw) return null;
    return { token, user: JSON.parse(raw) };
  } catch {
    return null;
  }
}

export async function login({ email, password }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();

  if (USE_PROTOTYPE_DATA) {
    await simulateLatency(380);
    if (!normalizedEmail || !password || password.length < 8) {
      const error = new Error('INVALID_CREDENTIALS');
      error.code = 'INVALID_CREDENTIALS';
      throw error;
    }

    const savedUsers = readProtoUsers();
    const matched = savedUsers.find((u) => u.email === normalizedEmail);
    const isDemo = normalizedEmail === demoStudentAccount.email;

    const user = matched
      ? { id: matched.id, fullName: matched.fullName, email: matched.email, role: matched.role }
      : isDemo
        ? { ...demoStudentAccount }
        : {
            id: `usr-${Date.now()}`,
            fullName: normalizedEmail
              .split('@')[0]
              .replace(/[._-]+/g, ' ')
              .replace(/\b\w/g, (ch) => ch.toUpperCase()),
            email: normalizedEmail,
            role: 'STUDENT',
          };

    const token = buildMockJwt(user);
    persistSession(token, user);
    return { token, user, mode: 'prototype' };
  }

  const data = await apiRequest('/auth/login', {
    method: 'POST',
    body: { email: normalizedEmail, password },
  });
  persistSession(data.token, data.user);
  return { ...data, mode: 'live' };
}

export async function register({ fullName, email, password }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const cleanName = String(fullName || '').trim();

  if (USE_PROTOTYPE_DATA) {
    await simulateLatency(420);
    const savedUsers = readProtoUsers();
    if (savedUsers.some((u) => u.email === normalizedEmail)) {
      const error = new Error('EMAIL_EXISTS');
      error.code = 'EMAIL_EXISTS';
      throw error;
    }

    const newUser = {
      id: `usr-${Date.now()}`,
      fullName: cleanName,
      email: normalizedEmail,
      role: 'STUDENT',
    };
    writeProtoUsers([...savedUsers, newUser]);

    const token = buildMockJwt(newUser);
    persistSession(token, newUser);
    return { token, user: newUser, mode: 'prototype' };
  }

  const data = await apiRequest('/auth/register', {
    method: 'POST',
    body: { fullName: cleanName, email: normalizedEmail, password },
  });
  persistSession(data.token, data.user);
  return { ...data, mode: 'live' };
}

export async function requestPasswordReset({ email }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();

  if (USE_PROTOTYPE_DATA) {
    await simulateLatency(360);
    return { ok: true, email: normalizedEmail, mode: 'prototype' };
  }

  return apiRequest('/auth/forgot-password', {
    method: 'POST',
    body: { email: normalizedEmail },
  });
}

export function getDemoStudentCredentials() {
  return { email: demoStudentAccount.email };
}

export function logout() {
  persistSession(null, null);
}
