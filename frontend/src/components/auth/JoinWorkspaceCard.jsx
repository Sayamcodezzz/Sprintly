import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

export default function JoinWorkspaceCard({ onJoin }) {
  const [inviteLink, setInviteLink] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()

  const handleJoin = async () => {
    if (!inviteLink.trim()) return

    setIsLoading(true)
    try {
      const response = await fetch('/api/join-workspace', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ inviteLink: inviteLink.trim() }),
      })

      const data = await response.json()

      if (response.ok) {
        // Successfully joined workspace
        setError('')
        onJoin()
      } else {
        setError(data.message || 'Failed to join workspace')
        setIsLoading(false)
      }
    } catch (error) {
      console.error('Join workspace failed', error)
      setError('Failed to join workspace. Please try again.')
      setIsLoading(false)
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
          onChange={(e) => setInviteLink(e.target.value)}
          disabled={isLoading}
        />
      </div>
      <button
        type="button"
        className="button-primary join-btn"
        disabled={isLoading}
        onClick={handleJoin}
      >
        {isLoading ? 'Joining...' : 'Join Workspace'}
      </button>
      {error && <p className="error-message">{error}</p>}
    </div>
  )
}