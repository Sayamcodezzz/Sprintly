import { useState } from 'react'

export default function JoinWorkspaceCard({ onJoin }) {
  const [inviteLink, setInviteLink] = useState('')
  const [error, setError] = useState('')

  const handleJoin = () => {
    if (!inviteLink.trim()) {
      setError('Enter an invitation link.')
      return
    }

    setError('Workspace invitations are not supported by the backend yet.')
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
        disabled={!inviteLink.trim()}
        onClick={handleJoin}
      >
        Join Workspace
      </button>
      {error && <p className="error-message" role="alert">{error}</p>}
    </div>
  )
}
