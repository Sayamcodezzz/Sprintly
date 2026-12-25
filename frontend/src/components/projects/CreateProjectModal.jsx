import { useEffect, useState } from 'react'
import Icon from '../icons/Icon'

export default function CreateProjectModal({
  isOpen,
  members = [],
  currentMemberId,
  onClose,
  onCreateProject,
}) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [visibility, setVisibility] = useState('PUBLIC')
  const [githubRepoUrl, setGithubRepoUrl] = useState('')
  const [startDate, setStartDate] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [selectedMemberIds, setSelectedMemberIds] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isOpen) return
    setName('')
    setDescription('')
    setVisibility('PUBLIC')
    setGithubRepoUrl('')
    setStartDate('')
    setDueDate('')
    setSelectedMemberIds([])
    setError('')
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const selectableMembers = members.filter(
    (member) => member.id !== currentMemberId,
  )

  const toggleMember = (memberId) => {
    setSelectedMemberIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId],
    )
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    const trimmedName = name.trim()
    if (trimmedName.length < 2) {
      setError('Project name must be at least 2 characters.')
      return
    }
    if (trimmedName.length > 100) {
      setError('Project name cannot exceed 100 characters.')
      return
    }

    const trimmedRepo = githubRepoUrl.trim()
    if (trimmedRepo) {
      try {
        const parsed = new URL(trimmedRepo)
        const validGithub =
          parsed.protocol === 'https:' &&
          parsed.hostname === 'github.com' &&
          /^\/[^/]+\/[^/]+\/?$/.test(parsed.pathname)
        if (!validGithub) {
          setError('Enter a valid GitHub repository URL (https://github.com/owner/repo).')
          return
        }
      } catch {
        setError('Enter a valid GitHub repository URL (https://github.com/owner/repo).')
        return
      }
    }

    if (startDate && dueDate && dueDate < startDate) {
      setError('Due date cannot be earlier than start date.')
      return
    }

    const payload = {
      name: trimmedName,
      description: description.trim() || null,
      visibility,
      githubRepoUrl: trimmedRepo || null,
      startDate: startDate || null,
      dueDate: dueDate || null,
      memberIds: selectedMemberIds,
    }

    setSubmitting(true)
    try {
      await onCreateProject(payload)
      onClose()
    } catch (err) {
      setError(err.message || 'Could not create project.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="proj-modal-backdrop" onClick={onClose}>
      <div
        className="proj-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-project-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="proj-modal__header">
          <div>
            <h2 id="create-project-title" className="proj-modal__title">
              Create New Project
            </h2>
            <p className="proj-modal__subtitle">
              Add a project to your workspace using Sprintly's project API.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <Icon name="x" size={16} />
          </button>
        </header>

        <form className="proj-modal__form" onSubmit={handleSubmit}>
          <label className="proj-field">
            <span className="proj-field__label">Project Name *</span>
            <input
              type="text"
              className="proj-field__input"
              placeholder="e.g. Sprintly Web App"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={100}
              disabled={submitting}
              autoFocus
              required
            />
          </label>

          <label className="proj-field">
            <span className="proj-field__label">Description</span>
            <textarea
              className="proj-field__input proj-field__textarea"
              rows={3}
              placeholder="Brief overview of this project..."
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              disabled={submitting}
            />
          </label>

          <div className="proj-field-row">
            <label className="proj-field">
              <span className="proj-field__label">Visibility</span>
              <select
                className="proj-field__input"
                value={visibility}
                onChange={(event) => setVisibility(event.target.value)}
                disabled={submitting}
              >
                <option value="PUBLIC">Public (all workspace members)</option>
                <option value="PRIVATE">Private (selected members only)</option>
              </select>
            </label>

            <label className="proj-field">
              <span className="proj-field__label">GitHub Repository URL</span>
              <input
                type="url"
                className="proj-field__input"
                placeholder="https://github.com/owner/repo"
                value={githubRepoUrl}
                onChange={(event) => setGithubRepoUrl(event.target.value)}
                disabled={submitting}
              />
            </label>
          </div>

          <div className="proj-field-row">
            <label className="proj-field">
              <span className="proj-field__label">Start Date</span>
              <input
                type="date"
                className="proj-field__input"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                disabled={submitting}
              />
            </label>

            <label className="proj-field">
              <span className="proj-field__label">Due Date</span>
              <input
                type="date"
                className="proj-field__input"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                disabled={submitting}
              />
            </label>
          </div>

          {selectableMembers.length > 0 && (
            <div className="proj-field">
              <span className="proj-field__label">
                Add Members ({selectedMemberIds.length} selected)
              </span>
              <div className="proj-member-picker">
                {selectableMembers.map((member) => {
                  const checked = selectedMemberIds.includes(member.id)
                  return (
                    <button
                      key={member.id}
                      type="button"
                      className={`proj-member-chip ${checked ? 'is-selected' : ''}`}
                      onClick={() => toggleMember(member.id)}
                      disabled={submitting}
                    >
                      <Icon name={checked ? 'check' : 'plus'} size={12} />
                      <span>{member.user?.name || member.user?.email || 'Member'}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {error && (
            <p className="proj-modal__error" role="alert">
              {error}
            </p>
          )}

          <div className="proj-modal__actions">
            <button
              type="button"
              className="btn proj-btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn proj-btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
