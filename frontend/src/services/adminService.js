import { apiRequest, USE_PROTOTYPE_DATA } from './apiClient';

export async function getAdminStats() {
  if (USE_PROTOTYPE_DATA) {
    return {
      totalUsers: 0,
      totalStudents: 0,
      activeStudents: 0,
      totalDocuments: 0,
      totalChatSessions: 0,
      totalQuizAttempts: 0,
      mode: 'prototype',
    };
  }
  return apiRequest('/admin/stats');
}

export async function getAdminUsers() {
  if (USE_PROTOTYPE_DATA) return [];
  return apiRequest('/admin/users');
}

export async function getAdminActivity() {
  if (USE_PROTOTYPE_DATA) return [];
  return apiRequest('/admin/activity');
}

export async function updateStudentStatus(userId, enabled) {
  return apiRequest(`/admin/users/${userId}/status`, {
    method: 'PATCH',
    body: { enabled },
  });
}

export async function deleteStudentAccount(userId) {
  return apiRequest(`/admin/users/${userId}`, {
    method: 'DELETE',
  });
}

export async function getAdminHealth() {
  if (USE_PROTOTYPE_DATA) {
    return {
      backend: { status: 'prototype' },
      aiService: { status: 'prototype' },
    };
  }
  return apiRequest('/admin/health');
}
