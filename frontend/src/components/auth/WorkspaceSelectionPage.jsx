import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AuthLayout from './AuthLayout'
import { apiRequest } from '../../api'

export default function WorkspaceSelectionPage({ onSelectWorkspace, onLogout }) {
  const [workspaces, setWorkspaces] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const load = async () => {
      try {
        const data = await apiRequest('/api/workspaces', { authenticated: true })
        setWorkspaces(data.data || [])
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const logout = async () => {
    if (loggingOut) return
    setError('')
    setLoggingOut(true)
    try {
      await onLogout()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoggingOut(false)
    }
  }

  const selectWorkspace = (workspace) => {
    onSelectWorkspace?.(workspace)
    navigate('/workspace')
  }

  return (
    <AuthLayout title="Welcome Back!" subtitle="Which workspace would you like to enter?">
      <div className="workspace-selection">
        {loading && <p className="workspace-status">Loading workspaces...</p>}
        {!loading && error && <p className="auth-error auth-form-error" role="alert">{error}</p>}
        {!loading && !error && workspaces.length === 0 && (
          <div className="workspace-empty">
            <strong>No workspaces found</strong>
            <p>Create a workspace or join one using an invitation link.</p>
          </div>
        )}
        {!loading && workspaces.map((workspace) => (
          <button
            type="button"
            className="workspace-horizontal-card"
            key={workspace.id}
            disabled={loggingOut}
            onClick={() => selectWorkspace(workspace)}
          >
            <span className="workspace-icon">{(workspace.workspaceName || workspace.name || 'S').charAt(0).toUpperCase()}</span>
            <span className="workspace-card-details">
              <strong>{workspace.workspaceName || workspace.name}</strong>
              {workspace.role && <small>{workspace.role}</small>}
            </span>
            <span className="workspace-enter">Enter <span aria-hidden="true">→</span></span>
          </button>
        ))}
        <div className="selection-actions">
          <button type="button" className="auth-button-secondary" disabled={loggingOut} onClick={() => navigate('/workspace-onboarding')}>Create or join workspace</button>
          <button type="button" className="auth-text-button" onClick={logout} disabled={loggingOut}>{loggingOut ? 'Logging out…' : 'Logout'}</button>
        </div>
      </div>
    </AuthLayout>
  )
}
