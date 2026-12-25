import { useState } from 'react'
import { acceptWorkspaceInvite } from '../../services/workspace.service'

export default function JoinWorkspaceCard({ onJoin }) {
  const [inviteLink, setInviteLink] = useState('')
  const [error, setError] = useState('')

  const [loading, setLoading] = useState(false)
  const handleJoin = async () => {
    if (!inviteLink.trim()) {
      setError('Enter an invitation link.')
      return
    }

    setLoading(true)
    setError('')
    try {
      const response = await acceptWorkspaceInvite(inviteLink)
      onJoin?.(response.data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="workspace-card join-card">
      <h3>Join a Workspace</h3>
      <p className="card-description">
        Have an invitation link? Enter it below to join your team.
      </p>
      <div className="input-group">
        <input
          type="text"
          className="input-field"
          placeholder="Enter invitation link..."
          value={inviteLink}
          onChange={(event) => {
            setInviteLink(event.target.value)
            setError('')
          }}
        />
      </div>
      <button
        type="button"
        className="button-primary join-btn"
        disabled={!inviteLink.trim() || loading}
        onClick={handleJoin}
      >
        {loading ? 'Joining...' : 'Join Workspace'}
      </button>
      {error && <p className="error-message" role="alert">{error}</p>}
    </div>
  )
}
