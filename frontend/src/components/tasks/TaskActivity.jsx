import Icon from '../icons/Icon'
import { MISSING_APIS } from '../../api/tasks'

function getInitials(name) {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function formatTime(dateValue) {
  if (!dateValue) return ''
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function TaskActivity({ activities = [], compact = false }) {
  if (activities.length === 0) {
    return (
      <div className={`drawer-empty-state ${compact ? 'is-compact' : ''}`}>
        {!compact && (
          <span className="drawer-empty-state__icon">
            <Icon name="clock" size={20} />
          </span>
        )}
        <p className="drawer-empty-state__title">
          {compact ? 'No activity history available' : 'Activity API not available yet'}
        </p>
        <p className="drawer-empty-state__text">{MISSING_APIS.activity}</p>
      </div>
    )
  }

  return (
    <ul className="task-activity-list">
      {activities.map((entry) => {
        const actorName = entry.actor?.name || 'User'
        return (
          <li key={entry.id} className="task-activity-item">
            {entry.actor?.avatar ? (
              <img
                src={entry.actor.avatar}
                alt={actorName}
                className="task-activity-item__avatar-img"
              />
            ) : (
              <span className="task-activity-item__avatar">
                {getInitials(actorName)}
              </span>
            )}

            <div className="task-activity-item__body">
              <div className="task-activity-item__meta">
                <strong className="task-activity-item__name">{actorName}</strong>
                <span className="task-activity-item__time">
                  {formatTime(entry.createdAt)}
                </span>
              </div>
              <p className="task-activity-item__text">{entry.message}</p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
