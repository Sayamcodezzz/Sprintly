import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import AuthLayout from './AuthLayout'
import AuthInput from './AuthInput'
import { apiRequest } from '../../api'
import { acceptWorkspaceInvite, parseInviteToken, PENDING_INVITE_KEY } from '../../services/workspace.service'

export default function WorkspaceOnboardingPage({ onWorkspaceCreated }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [inviteLink, setInviteLink] = useState(() => searchParams.get('invite') || sessionStorage.getItem(PENDING_INVITE_KEY) || '')
  const [workspaceName, setWorkspaceName] = useState('')
  const [loading, setLoading] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    const token = searchParams.get('invite')
    if (!token) return
    try {
      const valid = parseInviteToken(token)
      sessionStorage.setItem(PENDING_INVITE_KEY, valid)
      setInviteLink(valid)
    } catch (err) {
      setError(err.message)
    }
    setSearchParams({}, { replace: true })
  }, [searchParams, setSearchParams])

  const createWorkspace = async () => {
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
      onWorkspaceCreated?.({ ...data.data.workspace, workspaceName: data.data.workspace.name, role: data.data.owner.role })
      navigate('/workspace')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading('')
    }
  }

  const joinWorkspace = async () => {
    setError('')
    setLoading('join')
    try {
      const token = parseInviteToken(inviteLink)
      sessionStorage.setItem(PENDING_INVITE_KEY, token)
      const response = await acceptWorkspaceInvite(token)
      sessionStorage.removeItem(PENDING_INVITE_KEY)
      onWorkspaceCreated?.(response.data)
      navigate('/workspace')
    } catch (err) {
      setError(err.message || 'Unable to join workspace.')
    } finally {
      setLoading('')
    }
  }

  return (
    <AuthLayout
      title="Welcome to Sprintly!"
      subtitle="You're almost ready. Join an existing workspace or create a new one to start collaborating."
    >
      <div className="onboarding-options">
        <section className="workspace-option-card">
          <h2>Join a Workspace</h2>
          <p>Have an invitation link? Enter it below to join your team.</p>
          <AuthInput placeholder="Enter invitation link" value={inviteLink} onChange={(event) => setInviteLink(event.target.value)} disabled={!!loading} />
          <button type="button" className="auth-button-full" onClick={joinWorkspace} disabled={!inviteLink.trim() || !!loading}>{loading === 'join' ? 'Joining...' : 'Join Workspace'}</button>
          <p>Not signed in? <Link className="auth-link" to="/sign-in" onClick={() => { try { sessionStorage.setItem(PENDING_INVITE_KEY, parseInviteToken(inviteLink)) } catch { /* keep invalid input out of storage */ } }}>Sign in</Link></p>
        </section>
        <section className="workspace-option-card">
          <h2>Create a Workspace</h2>
          <p>Start a new collaborative space for your team.</p>
          <AuthInput placeholder="Workspace name" value={workspaceName} onChange={(event) => setWorkspaceName(event.target.value)} disabled={!!loading} />
          <button type="button" className="auth-button-full" onClick={createWorkspace} disabled={!!loading}>
            {loading === 'create' ? 'Creating...' : 'Create Workspace'}
          </button>
        </section>
      </div>
      {error && <p className="auth-error auth-form-error" role="alert">{error}</p>}
    </AuthLayout>
  )
}
