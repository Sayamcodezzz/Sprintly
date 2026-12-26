import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import AuthLayout from './AuthLayout'
import AuthInput from './AuthInput'
import { apiRequest, getAccessToken } from '../../api'
import { acceptWorkspaceInvite, parseInviteToken, PENDING_INVITE_KEY } from '../../services/workspace.service'

export default function WorkspaceSelectionPage({ onWorkspaceSelected, onLogout }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [inviteLink, setInviteLink] = useState(() => searchParams.get('invite') || sessionStorage.getItem(PENDING_INVITE_KEY) || '')
  const [joinOpen, setJoinOpen] = useState(Boolean(inviteLink))
  const [workspaces, setWorkspaces] = useState([])
  const [status, setStatus] = useState('loading')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const navigate = useNavigate()

  useEffect(() => {
    if (!searchParams.has('invite')) return
    try {
      const token = parseInviteToken(searchParams.get('invite'))
      sessionStorage.setItem(PENDING_INVITE_KEY, token)
      setInviteLink(token)
      setJoinOpen(true)
    } catch (err) {
      setError(err.message)
    }
    setSearchParams({}, { replace: true })
  }, [searchParams, setSearchParams])

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setStatus('loading')
      try {
        const response = await apiRequest('/api/workspaces', { authenticated: true })
        if (cancelled) return
        if (!Array.isArray(response.data)) throw new Error('Unable to load memberships.')
        if (!response.data.length) {
          navigate('/workspace-onboarding', { replace: true })
          return
        }
        setWorkspaces(response.data)
        setStatus('ready')
      } catch (err) {
        if (cancelled) return
        if (!getAccessToken()) navigate('/sign-in', { replace: true })
        else {
          setStatus('error')
          setError(err.message || 'Unable to load workspaces.')
        }
      }
    }
    void load()
    return () => { cancelled = true }
  }, [navigate, retry])

  const openWorkspace = (workspace) => {
    if (busy || status !== 'ready') return
    sessionStorage.removeItem(PENDING_INVITE_KEY)
    onWorkspaceSelected(workspace)
    navigate('/workspace', { replace: true })
  }

  const join = async (event) => {
    event.preventDefault()
    if (busy || status !== 'ready') return
    setBusy('join')
    setError('')
    try {
      const response = await acceptWorkspaceInvite(inviteLink)
      sessionStorage.removeItem(PENDING_INVITE_KEY)
      onWorkspaceSelected(response.data)
      navigate('/workspace', { replace: true })
    } catch (err) {
      setError(err.message || 'Unable to join workspace.')
    } finally {
      setBusy('')
    }
  }

  const logout = async () => {
    if (busy) return
    setBusy('logout')
    setError('')
    try { await onLogout() } catch (err) { setError(err.message) } finally { setBusy('') }
  }

  return (
    <AuthLayout wide title="Welcome back!" subtitle="Choose a workspace or join a new one.">
      <div className="workspace-selection">
        {status === 'loading' && <p className="workspace-status" role="status">Loading your workspaces…</p>}
        {status === 'error' && <button type="button" className="auth-button-secondary" onClick={() => { setError(''); setRetry((n) => n + 1) }}>Retry</button>}
        {status === 'ready' && <>
          <h2 className="workspace-selection-heading">Your workspaces</h2>
          {workspaces.map((workspace) => (
            <button type="button" className="workspace-horizontal-card" key={workspace.id} disabled={!!busy} onClick={() => openWorkspace(workspace)}>
              <span className="workspace-icon">{(workspace.workspaceName || workspace.name || 'W').slice(0, 1).toUpperCase()}</span>
              <span className="workspace-card-details"><strong>{workspace.workspaceName || workspace.name}</strong><small>{workspace.role === 'OWNER' ? 'Owner' : 'Member'}</small></span>
              <span className="workspace-enter">Open →</span>
            </button>
          ))}
          <section className="workspace-join-section">
            <h2 className="workspace-selection-heading">
              <button type="button" className="workspace-join-toggle" aria-expanded={joinOpen} disabled={!!busy} onClick={() => { setJoinOpen((open) => !open); setError('') }}>Join a new workspace <span aria-hidden="true">{joinOpen ? '−' : '+'}</span></button>
            </h2>
            {joinOpen && <form className="auth-form" onSubmit={join}>
              <AuthInput label="Invitation link" placeholder="Paste your invitation link" value={inviteLink} onChange={(event) => setInviteLink(event.target.value)} disabled={!!busy} />
              <button type="submit" className="auth-button-full" disabled={!inviteLink.trim() || !!busy}>{busy === 'join' ? 'Joining…' : 'Join workspace'}</button>
            </form>}
          </section>
        </>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        {status !== 'loading' && <button type="button" className="auth-text-button" onClick={logout} disabled={!!busy}>{busy === 'logout' ? 'Logging out…' : 'Log out'}</button>}
      </div>
    </AuthLayout>
  )
}
