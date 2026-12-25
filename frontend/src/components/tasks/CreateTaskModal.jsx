import { useEffect, useState } from 'react'
import Icon from '../icons/Icon'

const STATUS_LABELS = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  HOLD: 'On Hold',
  DONE: 'Completed',
}

export default function CreateTaskModal({
  isOpen,
  initialStatus = 'IN_PROGRESS',
  initialProjectId = '',
  projects = [],
  members = [],
  currentMemberId,
  onClose,
  onCreateTask,
}) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [projectId, setProjectId] = useState('')
  const [priority, setPriority] = useState('MEDIUM')
  const [status, setStatus] = useState(initialStatus)
  const [assignedToMemberId, setAssignedToMemberId] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isOpen) return
    setTitle('')
    setDescription('')
    setPriority('MEDIUM')
    setStatus(initialStatus || 'IN_PROGRESS')
    setProjectId(projects.some((project) => project.id === initialProjectId) ? initialProjectId : projects[0]?.id || '')
    setAssignedToMemberId(currentMemberId || '')
    setDueDate('')
    setError('')
  }, [isOpen, initialStatus, initialProjectId, projects, members, currentMemberId])

  useEffect(() => {
    if (!isOpen) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!projectId) {
      setError('Please select a project first.')
      return
    }
    if (!title.trim()) {
      setError('Task title is required.')
      return
    }

    setSubmitting(true)
    try {
      await onCreateTask({
        projectId,
        targetStatus: status,
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
        assignedToMemberId: assignedToMemberId || undefined,
        dueDate: dueDate || undefined,
      })
      onClose()
    } catch (err) {
      setError(err.message || 'Could not create task.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="tasks-modal-backdrop" onClick={onClose}>
      <div
        className="tasks-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-task-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="tasks-modal__header">
          <div>
            <h2 id="create-task-title" className="tasks-modal__title">
              Create New Task
            </h2>
            <p className="tasks-modal__subtitle">
              Column: <strong>{STATUS_LABELS[status] || status}</strong>
            </p>
          </div>
          <button
            type="button"
            className="task-drawer__close"
            onClick={onClose}
            aria-label="Close modal"
          >
            <Icon name="x" size={18} />
          </button>
        </header>

        <form className="tasks-modal__form" onSubmit={handleSubmit}>
          {projects.length === 0 && (
            <div className="tasks-modal__warning">
              <Icon name="info" size={15} />
              <span>
                No active projects. Create an active project before adding tasks.
              </span>
            </div>
          )}

          <label className="tasks-field">
            <span className="tasks-field__label">Project *</span>
            <select
              className="tasks-field__input"
              value={projectId}
              onChange={(event) => setProjectId(event.target.value)}
              disabled={submitting || projects.length === 0}
              required
            >
              {projects.length === 0 ? (
                <option value="">No projects available</option>
              ) : (
                projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))
              )}
            </select>
          </label>

          <label className="tasks-field">
            <span className="tasks-field__label">Task Title *</span>
            <input
              type="text"
              className="tasks-field__input"
              placeholder="e.g. Implement project activity notifications"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={150}
              disabled={submitting}
              autoFocus
              required
            />
          </label>

          <label className="tasks-field">
            <span className="tasks-field__label">Description</span>
            <textarea
              className="tasks-field__input tasks-field__textarea"
              rows={3}
              placeholder="Describe what needs to be done..."
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              disabled={submitting}
            />
          </label>

          <div className="tasks-field-row">
            <label className="tasks-field">
              <span className="tasks-field__label">Status</span>
              <select
                className="tasks-field__input"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                disabled={submitting}
              >
                <option value="IN_PROGRESS">In Progress</option>
                <option value="HOLD">On Hold</option>
                <option value="DONE">Completed</option>
                <option value="TODO">To Do</option>
              </select>
            </label>

            <label className="tasks-field">
              <span className="tasks-field__label">Priority</span>
              <select
                className="tasks-field__input"
                value={priority}
                onChange={(event) => setPriority(event.target.value)}
                disabled={submitting}
              >
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </label>
          </div>

          <div className="tasks-field-row">
            <label className="tasks-field">
              <span className="tasks-field__label">Assignee</span>
              <select
                className="tasks-field__input"
                value={assignedToMemberId}
                onChange={(event) => setAssignedToMemberId(event.target.value)}
                disabled={submitting}
              >
                <option value="">Assign to me</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.user?.name || member.user?.email || 'Member'}
                  </option>
                ))}
              </select>
            </label>

            <label className="tasks-field">
              <span className="tasks-field__label">Due Date</span>
              <input
                type="date"
                className="tasks-field__input"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                disabled={submitting}
              />
            </label>
          </div>

          {error && (
            <p className="tasks-modal__error" role="alert">
              {error}
            </p>
          )}

          <div className="tasks-modal__actions">
            <button
              type="button"
              className="tasks-btn tasks-btn--ghost"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="tasks-btn tasks-btn--primary"
              disabled={submitting || projects.length === 0}
            >
              {submitting ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
