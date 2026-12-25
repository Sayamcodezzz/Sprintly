import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AuthLayout from './AuthLayout'
import AuthInput from './AuthInput'
import { apiRequest } from '../../api'

export default function WorkspaceOnboardingPage({ onWorkspaceCreated }) {
  const [inviteLink, setInviteLink] = useState('')
  const [workspaceName, setWorkspaceName] = useState('')
  const [loading, setLoading] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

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
      onWorkspaceCreated?.(data.data.workspace)
      navigate('/workspace')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading('')
    }
  }

  const joinWorkspace = () => {
    setError(!inviteLink.trim()
      ? 'Enter an invitation link.'
      : 'Workspace invitation joining is not available yet because no join-invitation API exists.')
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
          <AuthInput placeholder="Enter invitation link" value={inviteLink} onChange={(event) => setInviteLink(event.target.value)} disabled={loading === 'join'} />
          <button type="button" className="auth-button-full" onClick={joinWorkspace} disabled={!inviteLink.trim() || !!loading}>Join Workspace</button>
        </section>
        <section className="workspace-option-card">
          <h2>Create a Workspace</h2>
          <p>Start a new collaborative space for your team.</p>
          <AuthInput placeholder="Workspace name" value={workspaceName} onChange={(event) => setWorkspaceName(event.target.value)} disabled={loading === 'create'} />
          <button type="button" className="auth-button-full" onClick={createWorkspace} disabled={loading === 'create'}>
            {loading === 'create' ? 'Creating...' : 'Create Workspace'}
          </button>
        </section>
      </div>
      {error && <p className="auth-error auth-form-error" role="alert">{error}</p>}
    </AuthLayout>
  )
}
