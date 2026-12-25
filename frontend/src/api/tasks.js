import { apiRequest } from '../api'

// ============================================================
// Helper: decode JWT payload (read-only) to get logged-in userId
// ============================================================

export function getLoggedInUserId() {
  try {
    const token = sessionStorage.getItem('sprintly-access-token')
    if (!token) return null
    const payloadPart = token.split('.')[1]
    if (!payloadPart) return null
    const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(atob(base64))
    return payload.sub || null
  } catch {
    return null
  }
}

export function getSavedUser() {
  try {
    return JSON.parse(sessionStorage.getItem('sprintly-current-user') || 'null')
  } catch {
    return null
  }
}

// ============================================================
// Existing Workspace & Project APIs
// ============================================================

// Note: GET /api/workspaces/:workspaceId/projects currently has bugs in the
// backend controller (workspace.controller.js), so this call may fail until
// those backend typos are fixed.
export function fetchWorkspaceProjects(workspaceId) {
  return apiRequest(`/api/workspaces/${workspaceId}/projects`, {
    authenticated: true,
  })
}

export function fetchWorkspaceMembers(workspaceId) {
  return apiRequest(`/api/workspaces/${workspaceId}/members`, {
    authenticated: true,
  })
}

export function fetchProjectById(projectId) {
  return apiRequest(`/api/projects/${projectId}`, {
    authenticated: true,
  })
}

export function fetchProjectMembers(projectId) {
  return apiRequest(`/api/projects/${projectId}/members`, {
    authenticated: true,
  })
}

export function createProject(workspaceId, projectData) {
  return apiRequest(`/api/workspaces/${workspaceId}/projects`, {
    method: 'POST',
    authenticated: true,
    body: projectData,
  })
}

export function deleteProject(projectId) {
  return apiRequest(`/api/projects/${projectId}`, {
    method: 'DELETE',
    authenticated: true,
  })
}

// ============================================================
// Existing Task APIs
// ============================================================

export function fetchProjectTasks(projectId) {
  return apiRequest(`/api/projects/${projectId}/tasks`, {
    authenticated: true,
  })
}

export function fetchTaskById(projectId, taskId) {
  return apiRequest(`/api/projects/${projectId}/tasks/${taskId}`, {
    authenticated: true,
  })
}

export function createTask(projectId, taskData) {
  return apiRequest(`/api/projects/${projectId}/tasks`, {
    method: 'POST',
    authenticated: true,
    body: taskData,
  })
}

export function updateTask(projectId, taskId, updates) {
  return apiRequest(`/api/projects/${projectId}/tasks/${taskId}`, {
    method: 'PATCH',
    authenticated: true,
    body: updates,
  })
}

export function deleteTask(projectId, taskId) {
  return apiRequest(`/api/projects/${projectId}/tasks/${taskId}`, {
    method: 'DELETE',
    authenticated: true,
  })
}

// ============================================================
// Missing Backend APIs (documented here; no fake responses)
// ============================================================
// The current backend does NOT provide endpoints or models for:
//   - Cross-project "My Tasks" (e.g. GET /api/tasks/my)
//   - Task comments (fetch / add)
//   - Task activity logs (fetch)
//   - Task checklist items (fetch / update)
//   - Changing a task's projectId
//   - Current user profile (GET /api/auth/me)
//   - IN_REVIEW status in Prisma TaskStatus enum (controller allows it, DB enum does not)

export const MISSING_APIS = {
  comments: 'Task comments API is not implemented in the backend yet.',
  activity: 'Task activity API is not implemented in the backend yet.',
  checklist: 'Task checklist API is not implemented in the backend yet.',
}
