import { useEffect } from 'react'
import Avatar from '../dashboard/Avatar'
import Icon from '../icons/Icon'

function formatDate(dateValue) {
  if (!dateValue) return 'Not set'
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return 'Not set'
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function getInitials(name) {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function getStatusClass(status) {
  if (status === 'COMPLETED') return 'badge--merged'
  if (status === 'INACTIVE') return 'badge--closed'
  return 'badge--open'
}

export default function ProjectDetailsModal({
  project,
  progress,
  deleting,
  onClose,
  onDeleteProject,
  onOpenTasks,
  onOpenDashboard,
}) {
  useEffect(() => {
    if (!project) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [project, onClose])

  if (!project) return null

  const memberCount = project._count?.members ?? project.members?.length ?? 0
  const taskTotal = progress?.total ?? project._count?.tasks ?? 0
  const taskDone = progress?.completed ?? 0
  const percent = progress?.percent ?? 0
  const projectMembers = project.members || []

  return (
    <div className="proj-modal-backdrop" onClick={onClose}>
      <div
        className="proj-modal proj-modal--wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-detail-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="proj-modal__header">
          <div className="proj-detail__title-row">
            <h2 id="project-detail-title" className="proj-modal__title">
              {project.name}
            </h2>
            <div className="proj-detail__badges">
              <span className={`badge ${getStatusClass(project.status)}`}>
                {project.status || 'ACTIVE'}
              </span>
              {project.visibility && (
                <span className="proj-visibility-pill">
                  <Icon
                    name={project.visibility === 'PRIVATE' ? 'lock' : 'users'}
                    size={11}
                  />
                  {project.visibility}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close project details"
          >
            <Icon name="x" size={16} />
          </button>
        </header>

        <div className="proj-detail__body">
          <p className="proj-detail__desc">
            {project.description || 'No description provided for this project.'}
          </p>

          <div className="proj-progress-block">
            <div className="proj-progress-block__top">
              <span>Task Completion</span>
              <span>
                {taskDone} / {taskTotal} done ({percent}%)
              </span>
            </div>
            <div className="proj-progress-track">
              <span
                className="proj-progress-fill"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>

          <dl className="proj-detail-grid">
            <div className="proj-detail-item">
              <dt>Members</dt>
              <dd>{memberCount}</dd>
            </div>
            <div className="proj-detail-item">
              <dt>Start Date</dt>
              <dd>{formatDate(project.startDate)}</dd>
            </div>
            <div className="proj-detail-item">
              <dt>Due Date</dt>
              <dd>{formatDate(project.dueDate)}</dd>
            </div>
            <div className="proj-detail-item">
              <dt>GitHub</dt>
              <dd>
                {project.githubRepoUrl ? (
                  <a
                    href={project.githubRepoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="proj-repo-link"
                  >
                    Repository
                    <Icon name="external-link" size={12} />
                  </a>
                ) : (
                  'Not linked'
                )}
              </dd>
            </div>
          </dl>

          {projectMembers.length > 0 && (
            <div className="proj-detail-members">
              <h3 className="proj-detail-members__title">Project Members</h3>
              <ul className="proj-detail-members__list">
                {projectMembers.map((member) => {
                  const user = member.workspaceMember?.user || member.user || {}
                  return (
                    <li key={member.id} className="proj-detail-member">
                      <Avatar
                        initials={getInitials(user.name || user.email)}
                        color="#8b5cf6"
                        size={28}
                        label={user.name || 'Member'}
                      />
                      <div className="proj-detail-member__info">
                        <span>{user.name || 'Unnamed User'}</span>
                        <small>{user.email || ''}</small>
                      </div>
                      <span className="proj-visibility-pill">{member.role}</span>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          <div className="proj-detail-note">
            <Icon name="info" size={14} />
            <span>
              Project editing is not yet mounted in{' '}
              <code>project.routes.js</code> (the controller exists, but no PATCH
              route is registered).
            </span>
          </div>
        </div>

        <footer className="proj-modal__footer">
          <button
            type="button"
            className="btn proj-btn-danger"
            onClick={() => onDeleteProject(project)}
            disabled={deleting}
          >
            <Icon name="trash" size={14} />
            {deleting ? 'Deleting...' : 'Delete'}
          </button>

          <div className="proj-modal__footer-right">
            <button
              type="button"
              className="btn proj-btn-secondary"
              onClick={onOpenDashboard}
            >
              GitHub View
            </button>
            <button
              type="button"
              className="btn proj-btn-primary"
              onClick={onOpenTasks}
            >
              Open My Tasks
              <Icon name="arrow-right" size={14} />
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}
