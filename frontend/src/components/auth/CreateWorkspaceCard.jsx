import { useState } from 'react'
import { apiRequest } from '../../api'

export default function CreateWorkspaceCard({ onCreate }) {
  const [workspaceName, setWorkspaceName] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleCreate = async () => {
    const name = workspaceName.trim()
    if (name.length < 2) {
      setError('Workspace name must be at least 2 characters.')
      return
    }

    setError('')
    setIsLoading(true)
    try {
      const response = await apiRequest('/api/workspaces', {
        method: 'POST',
        authenticated: true,
        body: { name },
      })
      onCreate?.(response.data?.workspace || response.data)
    } catch (err) {
      setError(err.message || 'Failed to create workspace.')
    } finally {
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
          onChange={(event) => setWorkspaceName(event.target.value)}
          disabled={isLoading}
        />
      </div>
      <button
        type="button"
        className="button-primary create-btn"
        disabled={isLoading || workspaceName.trim().length < 2}
        onClick={handleCreate}
      >
        {isLoading ? 'Creating...' : 'Create Workspace'}
      </button>
      {error && <p className="error-message" role="alert">{error}</p>}
    </div>
  )
}
