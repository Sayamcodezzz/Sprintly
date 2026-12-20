import { useState } from 'react'
import { createProject } from '../../services/project.service'
import './CreateProjectModal.css'

const initialForm = {
  name: '',
  description: '',
  visibility: 'PUBLIC',
  githubRepoUrl: '',
  startDate: '',
  dueDate: '',
}

export default function CreateProjectModal({ workspaceId, onClose, onCreated }) {
  const [form, setForm] = useState(initialForm)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const updateField = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    const name = form.name.trim()
    const description = form.description.trim()
    const githubRepoUrl = form.githubRepoUrl.trim()

    if (name.length < 2 || name.length > 100) {
      setError('Project name must be between 2 and 100 characters.')
      return
    }

    if (form.startDate && form.dueDate && form.dueDate < form.startDate) {
      setError('Due date cannot be earlier than start date.')
      return
    }

    if (githubRepoUrl) {
      try {
        const url = new URL(githubRepoUrl)
        if (
          url.protocol !== 'https:' ||
          url.hostname !== 'github.com' ||
          !/^\/[^/]+\/[^/]+\/?$/.test(url.pathname)
        ) {
          throw new Error()
        }
      } catch {
        setError('Enter a valid GitHub repository URL.')
        return
      }
    }

    const payload = {
      name,
      description: description || null,
      visibility: form.visibility,
      githubRepoUrl: githubRepoUrl || null,
      startDate: form.startDate || null,
      dueDate: form.dueDate || null,
      memberIds: [],
    }

    setLoading(true)
    try {
      const response = await createProject(workspaceId, payload)
      onCreated(response.data)
    } catch (err) {
      setError(err.message || 'Unable to create project. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="project-modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !loading) onClose()
    }}>
      <section
        className="project-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-project-title"
      >
        <div className="project-modal__header">
          <div>
            <h2 id="create-project-title">Create a project</h2>
            <p>Set up a project in this workspace.</p>
          </div>
          <button
            type="button"
            className="project-modal__close"
            onClick={onClose}
            disabled={loading}
            aria-label="Close dialog"
          >
            ×
          </button>
        </div>

        <form className="project-form" onSubmit={handleSubmit}>
          <label className="project-form__field">
            <span>Project name <b>*</b></span>
            <input
              name="name"
              value={form.name}
              onChange={updateField}
              placeholder="e.g. Sprintly Web App"
              minLength={2}
              maxLength={100}
              required
              autoFocus
              disabled={loading}
            />
          </label>

          <label className="project-form__field">
            <span>Description</span>
            <textarea
              name="description"
              value={form.description}
              onChange={updateField}
              placeholder="What is this project about?"
              rows={3}
              disabled={loading}
            />
          </label>

          <div className="project-form__row">
            <label className="project-form__field">
              <span>Visibility</span>
              <select name="visibility" value={form.visibility} onChange={updateField} disabled={loading}>
                <option value="PUBLIC">Public</option>
                <option value="PRIVATE">Private</option>
              </select>
            </label>
            <label className="project-form__field">
              <span>GitHub repository URL</span>
              <input
                type="url"
                name="githubRepoUrl"
                value={form.githubRepoUrl}
                onChange={updateField}
                placeholder="https://github.com/owner/repo"
                disabled={loading}
              />
            </label>
          </div>

          <div className="project-form__row">
            <label className="project-form__field">
              <span>Start date</span>
              <input type="date" name="startDate" value={form.startDate} onChange={updateField} disabled={loading} />
            </label>
            <label className="project-form__field">
              <span>Due date</span>
              <input type="date" name="dueDate" value={form.dueDate} onChange={updateField} disabled={loading} />
            </label>
          </div>

          {error && <p className="project-form__error" role="alert">{error}</p>}

          <div className="project-modal__actions">
            <button type="button" className="project-button project-button--secondary" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="project-button project-button--primary" disabled={loading || !workspaceId}>
              {loading ? 'Creating...' : 'Create project'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
