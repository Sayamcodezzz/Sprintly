import { useEffect, useState } from 'react'
import Icon from '../icons/Icon'
import TaskChecklist from './TaskChecklist'
import TaskActivity from './TaskActivity'

const STATUS_OPTIONS = [
  { value: 'TODO', label: 'To Do', tone: 'slate' },
  { value: 'IN_PROGRESS', label: 'In Progress', tone: 'blue' },
  { value: 'HOLD', label: 'On Hold', tone: 'amber' },
  { value: 'IN_REVIEW', label: 'In Review', tone: 'green' },
  { value: 'DONE', label: 'Completed', tone: 'emerald' },
]

const PRIORITY_OPTIONS = [
  { value: 'HIGH', label: 'High', tone: 'high' },
  { value: 'MEDIUM', label: 'Medium', tone: 'medium' },
  { value: 'LOW', label: 'Low', tone: 'low' },
]

function toDateInputValue(dateValue) {
  if (!dateValue) return ''
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}

function getInitials(name) {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export default function TaskOverview({
  task,
  members = [],
  saving,
  onUpdateTask,
  onOpenActivityTab,
}) {
  const [description, setDescription] = useState(task.description || '')
  const [editingDescription, setEditingDescription] = useState(false)

  useEffect(() => {
    setDescription(task.description || '')
    setEditingDescription(false)
  }, [task.id, task.description])

  const statusTone =
    STATUS_OPTIONS.find((item) => item.value === task.status)?.tone || 'blue'
  const priorityTone = (task.priority || 'MEDIUM').toLowerCase()
  const assigneeName = task.assignedTo?.user?.name || 'Unassigned'
  const projectName = task.projectName || 'Project'

  const handleSaveDescription = async () => {
    const trimmed = description.trim()
    await onUpdateTask(task, { description: trimmed || null })
    setEditingDescription(false)
  }

  return (
    <div className="task-overview">
      <div className="drawer-fields">
        <div className="drawer-field">
          <span className="drawer-field__label">
            <Icon name="sync" size={14} />
            Status
          </span>
          <div className="drawer-field__value">
            <select
              className={`drawer-pill-select drawer-pill-select--${statusTone}`}
              value={task.status}
              disabled={saving}
              onChange={(event) =>
                onUpdateTask(task, { status: event.target.value })
              }
              aria-label="Task status"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="drawer-field">
          <span className="drawer-field__label">
            <Icon name="flag" size={14} />
            Priority
          </span>
          <div className="drawer-field__value">
            <select
              className={`drawer-pill-select drawer-pill-select--priority-${priorityTone}`}
              value={task.priority || 'MEDIUM'}
              disabled={saving}
              onChange={(event) =>
                onUpdateTask(task, { priority: event.target.value })
              }
              aria-label="Task priority"
            >
              {PRIORITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="drawer-field">
          <span className="drawer-field__label">
            <Icon name="users" size={14} />
            Assignee
          </span>
          <div className="drawer-field__value drawer-assignee">
            <span className="drawer-assignee__avatar">
              {getInitials(assigneeName)}
            </span>
            <select
              className="drawer-inline-select"
              value={task.assignedToMemberId || ''}
              disabled={saving || members.length === 0}
              onChange={(event) =>
                onUpdateTask(task, { assignedToMemberId: event.target.value })
              }
              aria-label="Task assignee"
            >
              {members.length === 0 && (
                <option value={task.assignedToMemberId || ''}>
                  {assigneeName}
                </option>
              )}
              {members.map((member) => {
                const memberId = member.workspaceMember?.id || member.id
                const memberUser = member.workspaceMember?.user || member.user
                return (
                  <option key={memberId} value={memberId}>
                    {memberUser?.name || memberUser?.email || 'Member'}
                  </option>
                )
              })}
            </select>
          </div>
        </div>

        <div className="drawer-field">
          <span className="drawer-field__label">
            <Icon name="calendar" size={14} />
            Due Date
          </span>
          <div className="drawer-field__value drawer-date-wrap">
            <input
              type="date"
              className="drawer-date-input"
              value={toDateInputValue(task.dueDate)}
              disabled={saving}
              onChange={(event) =>
                onUpdateTask(task, { dueDate: event.target.value || null })
              }
              aria-label="Task due date"
            />
          </div>
        </div>

        <div className="drawer-field">
          <span className="drawer-field__label">
            <Icon name="folder" size={14} />
            Project
          </span>
          <div className="drawer-field__value">
            <span className="drawer-project-badge">
              <span className="drawer-project-badge__icon">
                {projectName.charAt(0).toUpperCase()}
              </span>
              {projectName}
            </span>
          </div>
        </div>
      </div>

      <section className="drawer-section">
        <div className="drawer-section__header">
          <h4 className="drawer-section__title">Description</h4>
          {!editingDescription && (
            <button
              type="button"
              className="drawer-section__link"
              onClick={() => setEditingDescription(true)}
            >
              Edit
            </button>
          )}
        </div>

        {editingDescription ? (
          <div className="drawer-desc-editor">
            <textarea
              className="drawer-textarea"
              rows={4}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Add a description for this task..."
              autoFocus
            />
            <div className="drawer-desc-actions">
              <button
                type="button"
                className="tasks-btn tasks-btn--ghost"
                onClick={() => {
                  setDescription(task.description || '')
                  setEditingDescription(false)
                }}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="button"
                className="tasks-btn tasks-btn--primary"
                onClick={handleSaveDescription}
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        ) : (
          <p
            className={`drawer-description ${!task.description ? 'is-empty' : ''}`}
            onClick={() => setEditingDescription(true)}
          >
            {task.description || 'Click to add a task description.'}
          </p>
        )}
      </section>

      <TaskChecklist items={[]} />

      <section className="drawer-section">
        <div className="drawer-section__header">
          <h4 className="drawer-section__title">Activity</h4>
          <button
            type="button"
            className="drawer-section__link"
            onClick={onOpenActivityTab}
          >
            View all →
          </button>
        </div>
        <TaskActivity activities={[]} compact />
      </section>
    </div>
  )
}
