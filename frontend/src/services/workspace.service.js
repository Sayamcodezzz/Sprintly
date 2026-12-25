import { apiRequest } from '../api'

export const PENDING_INVITE_KEY = 'sprintly-pending-invite'

export function parseInviteToken(input) {
  const value = String(input || '').trim()
  if (/^[a-f0-9]{64}$/.test(value)) return value
  try {
    const token = new URL(value).searchParams.get('invite')
    if (/^[a-f0-9]{64}$/.test(token || '')) return token
  } catch { /* not a URL */ }
  throw new Error('Enter a valid Sprintly invitation link.')
}

export function createWorkspaceInvite(workspaceId, email) {
  return apiRequest(`/api/workspaces/${encodeURIComponent(workspaceId)}/invitations`, {
    method: 'POST', authenticated: true, body: { email },
  })
}

export function acceptWorkspaceInvite(input) {
  const token = parseInviteToken(input)
  return apiRequest('/api/workspaces/invitations/accept', {
    method: 'POST', authenticated: true, body: { token },
  })
}
