import { useState } from 'react'
import Icon from '../icons/Icon'

const PRIORITY_LABELS = {
  HIGH: 'High',
  MEDIUM: 'Medium',
  LOW: 'Low',
}

function formatDueDate(dateValue) {
  if (!dateValue) return 'No due date'
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return 'No due date'
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function getInitials(name) {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function getAvatarColor(name) {
  const palette = ['#7c3aed', '#3b82f6', '#ec4899', '#f59e0b', '#10b981', '#6366f1']
  if (!name) return palette[0]
  let total = 0
  for (let i = 0; i < name.length; i += 1) {
    total += name.charCodeAt(i)
  }
  return palette[total % palette.length]
}

export default function TaskCard({
  task,
  columnColor,
  isSelected,
  isDragging,
  onSelect,
  onDelete,
  onDragStart,
  onDragEnd,
}) {
  const [menuOpen, setMenuOpen] = useState(false)

  const assigneeUser = task.assignedTo?.user
  const assigneeName = assigneeUser?.name || 'Unassigned'
  const projectName = task.projectName || 'Project'
  const priority = task.priority || 'MEDIUM'
  const priorityClass = `task-priority task-priority--${priority.toLowerCase()}`

  const handleCardClick = () => {
    setMenuOpen(false)
    onSelect(task)
  }

  const handleMenuToggle = (event) => {
    event.stopPropagation()
    setMenuOpen((open) => !open)
  }

  const handleDeleteClick = (event) => {
    event.stopPropagation()
    setMenuOpen(false)
    onDelete(task)
  }

  return (
    <article
      className={`task-card ${isSelected ? 'is-selected' : ''} ${isDragging ? 'is-dragging' : ''}`}
      style={{ '--task-accent': columnColor }}
      draggable
      onDragStart={(event) => onDragStart(event, task)}
      onDragEnd={onDragEnd}
      onClick={handleCardClick}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          handleCardClick()
        }
      }}
    >
      <div className="task-card__top">
        <span className="task-card__project" title={projectName}>
          <span className="task-card__project-icon">
            {projectName.charAt(0).toUpperCase()}
          </span>
          <span className="task-card__project-name">{projectName}</span>
        </span>

        <div className="task-card__menu-wrap">
          {task.status === 'TODO' && (
            <span className="task-card__sub-badge" title="Backend status is TODO">
              To Do
            </span>
          )}
          <button
            type="button"
            className="task-card__menu-btn"
            aria-label="Task options"
            aria-expanded={menuOpen}
            onClick={handleMenuToggle}
          >
            <Icon name="more-vertical" size={15} />
          </button>

          {menuOpen && (
            <div
              className="task-card__menu"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="task-card__menu-item"
                onClick={handleCardClick}
              >
                <Icon name="info" size={13} />
                Open details
              </button>
              <button
                type="button"
                className="task-card__menu-item is-danger"
                onClick={handleDeleteClick}
              >
                <Icon name="trash" size={13} />
                Delete task
              </button>
            </div>
          )}
        </div>
      </div>

      <h3 className="task-card__title">{task.title}</h3>

      <div className="task-card__footer">
        <span className="task-card__date">
          <Icon name="calendar" size={13} />
          {formatDueDate(task.dueDate)}
        </span>

        <div className="task-card__right">
          <span className={priorityClass}>
            {PRIORITY_LABELS[priority] || priority}
          </span>

          {assigneeUser?.avatar ? (
            <img
              src={assigneeUser.avatar}
              alt={assigneeName}
              title={assigneeName}
              className="task-card__avatar-img"
            />
          ) : (
            <span
              className="task-card__avatar"
              style={{ backgroundColor: getAvatarColor(assigneeName) }}
              title={assigneeName}
              aria-label={assigneeName}
            >
              {getInitials(assigneeName)}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}
