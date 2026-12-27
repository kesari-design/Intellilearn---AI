import { apiRequest, simulateLatency, USE_PROTOTYPE_DATA } from './apiClient';
import {
  sampleDashboardSummary,
  sampleFullAnalytics,
  sampleNotifications,
} from '../data/prototype/sampleAnalytics';
import { sampleKnowledgeMap } from '../data/prototype/sampleKnowledgeMap';
import { samplePlannerTasks } from '../data/prototype/samplePlanner';
import { landingWeeklyMetrics } from '../data/prototype/sampleLanding';

const PLANNER_KEY = 'intellilearn_proto_planner';

export function getLandingWeeklyMetrics() {
  return landingWeeklyMetrics.map((row) => ({ ...row }));
}

export async function getDashboardSummary() {
  if (USE_PROTOTYPE_DATA) {
    await simulateLatency(200);
    return {
      ...sampleDashboardSummary,
      weeklyProgress: sampleDashboardSummary.weeklyProgress.map((item) => ({ ...item })),
      continueLearning: sampleDashboardSummary.continueLearning.map((item) => ({ ...item })),
      recommendedTopics: sampleDashboardSummary.recommendedTopics.map((item) => ({ ...item })),
    };
  }
  return apiRequest('/analytics/dashboard');
}

export async function getFullAnalytics() {
  if (USE_PROTOTYPE_DATA) {
    await simulateLatency(200);
    return {
      ...sampleFullAnalytics,
      weeklyProgress: sampleDashboardSummary.weeklyProgress.map((i) => ({ ...i })),
    };
  }
  return apiRequest('/analytics/full');
}

export async function getKnowledgeMap() {
  if (USE_PROTOTYPE_DATA) {
    await simulateLatency(160);
    return {
      nodes: sampleKnowledgeMap.nodes.map((n) => ({ ...n })),
      edges: sampleKnowledgeMap.edges.map((e) => ({ ...e })),
    };
  }
  return apiRequest('/knowledge-map');
}

export function readPlannerTasks() {
  try {
    const raw = window.localStorage.getItem(PLANNER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  const initial = samplePlannerTasks.map((t) => ({ ...t }));
  writePlannerTasks(initial);
  return initial;
}

export function writePlannerTasks(tasks) {
  try {
    window.localStorage.setItem(PLANNER_KEY, JSON.stringify(tasks));
  } catch {
    // Ignore quota errors
  }
}

export async function listPlannerTasks() {
  if (USE_PROTOTYPE_DATA) {
    return readPlannerTasks();
  }
  return apiRequest('/planner/tasks');
}

export async function createPlannerTask(task) {
  if (USE_PROTOTYPE_DATA) {
    const created = { ...task, id: `task-${Date.now()}` };
    const next = [...readPlannerTasks(), created];
    writePlannerTasks(next);
    return created;
  }
  return apiRequest('/planner/tasks', { method: 'POST', body: task });
}

export async function updatePlannerTask(taskId, patch) {
  if (USE_PROTOTYPE_DATA) {
    const next = readPlannerTasks().map((tk) => (tk.id === taskId ? { ...tk, ...patch } : tk));
    writePlannerTasks(next);
    return next.find((tk) => tk.id === taskId) || null;
  }
  return apiRequest(`/planner/tasks/${taskId}`, { method: 'PATCH', body: patch });
}

export async function deletePlannerTask(taskId) {
  if (USE_PROTOTYPE_DATA) {
    const next = readPlannerTasks().filter((tk) => tk.id !== taskId);
    writePlannerTasks(next);
    return { deletedId: taskId };
  }
  return apiRequest(`/planner/tasks/${taskId}`, { method: 'DELETE' });
}

export async function listNotifications() {
  if (USE_PROTOTYPE_DATA) {
    await simulateLatency(120);
    return sampleNotifications.map((item) => ({ ...item }));
  }
  return apiRequest('/notifications');
}
