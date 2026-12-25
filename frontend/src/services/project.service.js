import { apiRequest } from '../api'

export const createProject = (workspaceId, projectData) => {
  if (!workspaceId) {
    throw new Error('Select a workspace before creating a project.')
  }

  return apiRequest(`/api/workspaces/${encodeURIComponent(workspaceId)}/projects`, {
    method: 'POST',
    authenticated: true,
    body: projectData,
  })
}
