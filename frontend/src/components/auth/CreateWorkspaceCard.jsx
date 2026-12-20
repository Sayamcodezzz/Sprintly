import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

export default function CreateWorkspaceCard({ onCreate }) {
  const [workspaceName, setWorkspaceName] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()

  const handleCreate = async () => {
    if (!workspaceName.trim()) return

    setIsLoading(true)
    try {
      const response = await fetch('/api/create-workspace', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: workspaceName.trim() }),
      })

      const data = await response.json()

      if (response.ok) {
        // Successfully created workspace
        setError('')
        onCreate()
      } else {
        setError(data.message || 'Failed to create workspace')
        setIsLoading(false)
      }
    } catch (error) {
      console.error('Create workspace failed', error)
      setError('Failed to create workspace. Please try again.')
      setIsLoading(false)
    }
  }

  return (
    <div className="workspace-card create-card">
      <h3>Create a Workspace</h3>
      <p className="card-description">
        Start a new collaborative space for your team.
      </p>
      <div className="input-group">
        <input
          type="text"
          className="input-field"
          placeholder="Workspace name"
          value={workspaceName}
          onChange={(e) => setWorkspaceName(e.target.value)}
          disabled={isLoading}
        />
      </div>
      <button
        type="button"
        className="button-primary create-btn"
        disabled={isLoading}
        onClick={handleCreate}
      >
        {isLoading ? 'Creating...' : 'Create Workspace'}
      </button>
      {error && <p className="error-message">{error}</p>}
    </div>
  )
}