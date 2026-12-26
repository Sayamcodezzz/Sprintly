import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import AuthLayout from './AuthLayout'
import AuthInput from './AuthInput'
import { apiRequest, getAccessToken } from '../../api'
import { acceptWorkspaceInvite, parseInviteToken, PENDING_INVITE_KEY } from '../../services/workspace.service'

export default function WorkspaceOnboardingPage({ onWorkspaceCreated, onLogout }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [entryInvite] = useState(() => searchParams.get('invite') || sessionStorage.getItem(PENDING_INVITE_KEY) || '')
  const [inviteLink, setInviteLink] = useState(entryInvite)
  const [choice, setChoice] = useState(entryInvite ? 'join' : '')
  const [workspaceName, setWorkspaceName] = useState('')
  const [loading, setLoading] = useState('')
  const [error, setError] = useState('')
  const [membershipState, setMembershipState] = useState({ status: 'loading', workspaces: [] })
  const [retry, setRetry] = useState(0)
  const navigate = useNavigate()

  useEffect(() => {
    if (!searchParams.has('invite')) return
    try {
      sessionStorage.setItem(PENDING_INVITE_KEY, parseInviteToken(searchParams.get('invite')))
    } catch (err) {
      setError(err.message)
    }
    setSearchParams({}, { replace: true })
  }, [searchParams, setSearchParams])

  useEffect(() => {
    let cancelled = false
    const loadMemberships = async () => {
      setMembershipState({ status: 'loading', workspaces: [] })
      try {
        const data = await apiRequest('/api/workspaces', { authenticated: true })
        if (cancelled) return
        if (!Array.isArray(data.data)) throw new Error('Unable to load workspace memberships.')
        const workspaces = data.data
        if (workspaces.length) {
          navigate('/workspace-selection', { replace: true })
          return
        }
        setMembershipState({ status: 'ready', workspaces })
      } catch (err) {
        if (cancelled) return
        if (!getAccessToken()) {
          navigate('/sign-in', { replace: true })
          return
        }
        setMembershipState({ status: 'error', workspaces: [] })
        setError(err.message || 'Unable to load workspace memberships.')
      }
    }
    void loadMemberships()
    return () => { cancelled = true }
  }, [retry, navigate])

  const canCreate = membershipState.status === 'ready' && membershipState.workspaces.length === 0

  const createWorkspace = async () => {
    if (!canCreate || choice !== 'create' || loading) return
    setError('')
    if (workspaceName.trim().length < 2) {
      setError('Workspace name must be at least 2 characters.')
      return
    }
    setLoading('create')
    try {
      const data = await apiRequest('/api/workspaces', {
        method: 'POST',
        authenticated: true,
        body: { name: workspaceName.trim() },
      })
      sessionStorage.removeItem(PENDING_INVITE_KEY)
      onWorkspaceCreated({ ...data.data.workspace, workspaceName: data.data.workspace.name, role: data.data.owner.role })
      navigate('/workspace', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading('')
    }
  }

  const joinWorkspace = async () => {
    if (membershipState.status !== 'ready' || choice !== 'join' || loading) return
    setError('')
    setLoading('join')
    try {
      const token = parseInviteToken(inviteLink)
      sessionStorage.setItem(PENDING_INVITE_KEY, token)
      const response = await acceptWorkspaceInvite(token)
      sessionStorage.removeItem(PENDING_INVITE_KEY)
      onWorkspaceCreated(response.data)
      navigate('/workspace', { replace: true })
    } catch (err) {
      setError(err.message || 'Unable to join workspace.')
    } finally {
      setLoading('')
    }
  }

  const cancelChoice = () => {
    if (loading) return
    setChoice('')
    setError('')
    setInviteLink('')
    setWorkspaceName('')
    sessionStorage.removeItem(PENDING_INVITE_KEY)
  }

  const logout = async () => {
    if (loading) return
    setLoading('logout')
    setError('')
    try {
      await onLogout()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading('')
    }
  }

  return (
    <AuthLayout wide
      title={membershipState.status !== 'ready' ? 'Sprintly' : canCreate ? 'Welcome to Sprintly!' : 'Join a Workspace'}
      subtitle={canCreate ? "You're almost ready. Join an existing workspace or create a new one to start collaborating." : undefined}
    >
      {membershipState.status === 'loading' && <p className="workspace-status" role="status">Loading workspace…</p>}
      {membershipState.status === 'error' && <button type="button" className="auth-button-secondary" onClick={() => { setError(''); setRetry((value) => value + 1) }}>Retry</button>}
      {membershipState.status === 'ready' && (
        <div className="onboarding-options">
          <section className={`workspace-option-card${choice === 'create' ? ' is-disabled' : ''}`} aria-disabled={choice === 'create'}>
            <h2>Join a Workspace</h2>
            <p>Have an invitation link? Enter it below to join your team.</p>
            {choice === 'join' ? <>
              <AuthInput label="Invitation link" placeholder="Enter invitation link" value={inviteLink} onChange={(event) => setInviteLink(event.target.value)} disabled={!!loading} />
              <button type="button" className="auth-button-full" onClick={joinWorkspace} disabled={!inviteLink.trim() || !!loading}>{loading === 'join' ? 'Joining...' : 'Join Workspace'}</button>
            </> : <button type="button" className="auth-button-full" disabled={!!loading || choice === 'create'} onClick={() => { setChoice('join'); setError('') }}>Join Workspace</button>}
          </section>
          {canCreate && <section className={`workspace-option-card${choice === 'join' ? ' is-disabled' : ''}`} aria-disabled={choice === 'join'}>
            <h2>Create a Workspace</h2>
            <p>Start a new collaborative space for your team.</p>
            {choice === 'create' ? <>
              <AuthInput label="Workspace name" placeholder="Workspace name" value={workspaceName} onChange={(event) => setWorkspaceName(event.target.value)} disabled={!!loading} />
              <button type="button" className="auth-button-full" onClick={createWorkspace} disabled={!!loading || workspaceName.trim().length < 2}>{loading === 'create' ? 'Creating...' : 'Create Workspace'}</button>
            </> : <button type="button" className="auth-button-full" disabled={!!loading || choice === 'join'} onClick={() => { setChoice('create'); setError('') }}>Create Workspace</button>}
          </section>}
        </div>
      )}
      {error && <p className="auth-error auth-form-error" role="alert">{error}</p>}
      <div className="auth-footer-links">
        {choice && membershipState.status === 'ready' && <button type="button" className="auth-text-button onboarding-cancel" onClick={cancelChoice} disabled={!!loading}>Cancel selection</button>}
        <button type="button" className="auth-text-button" onClick={logout} disabled={!!loading || membershipState.status === 'loading'}>{loading === 'logout' ? 'Logging out…' : 'Log out'}</button>
      </div>
    </AuthLayout>
  )
}
