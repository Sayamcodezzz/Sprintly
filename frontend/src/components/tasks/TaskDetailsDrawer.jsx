import { useEffect, useState } from 'react'
import Icon from '../icons/Icon'
import TaskOverview from './TaskOverview'
import TaskComments from './TaskComments'
import TaskActivity from './TaskActivity'
import { MISSING_APIS } from '../../api/tasks'

function getInitials(name) {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export default function TaskDetailsDrawer({
  task,
  members = [],
  currentUser,
  saving,
  error,
  onClose,
  onUpdateTask,
  onDeleteTask,
}) {
  const [activeTab, setActiveTab] = useState('overview')
  const [editingTitle, setEditingTitle] = useState(false)
  const [titleValue, setTitleValue] = useState('')
  const [quickComment, setQuickComment] = useState('')
  const [quickCommentNotice, setQuickCommentNotice] = useState('')

  useEffect(() => {
    setActiveTab('overview')
    setEditingTitle(false)
    setTitleValue(task?.title || '')
    setQuickComment('')
    setQuickCommentNotice('')
  }, [task?.id])

  useEffect(() => {
    setTitleValue(task?.title || '')
  }, [task?.title])

  useEffect(() => {
    if (!task) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [task, onClose])

  if (!task) return null

  const projectName = task.projectName || 'Project'

  const handleTitleSave = async () => {
    const trimmed = titleValue.trim()
    setEditingTitle(false)
    if (!trimmed || trimmed === task.title) {
      setTitleValue(task.title)
      return
    }
    await onUpdateTask(task, { title: trimmed })
  }

  const handleQuickCommentSubmit = (event) => {
    event.preventDefault()
    if (!quickComment.trim()) return
    setQuickCommentNotice(MISSING_APIS.comments)
  }

  return (
    <div className="task-drawer-backdrop" onClick={onClose}>
      <aside
        className="task-drawer"
        aria-label="Task details"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="task-drawer__header">
          <div className="task-drawer__header-main">
            <span className="task-drawer__check">
              <Icon name="check" size={18} strokeWidth={2.5} />
            </span>

            <div className="task-drawer__title-group">
              {editingTitle ? (
                <input
                  type="text"
                  className="task-drawer__title-input"
                  value={titleValue}
                  onChange={(event) => setTitleValue(event.target.value)}
                  onBlur={handleTitleSave}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') handleTitleSave()
                    if (event.key === 'Escape') {
                      setTitleValue(task.title)
                      setEditingTitle(false)
                    }
                  }}
                  maxLength={150}
                  autoFocus
                />
              ) : (
                <h2
                  className="task-drawer__title"
                  onClick={() => setEditingTitle(true)}
                  title="Click to edit title"
                >
                  {task.title}
                </h2>
              )}

              <span className="task-drawer__project-pill">
                <span className="task-card__project-icon">
                  {projectName.charAt(0).toUpperCase()}
                </span>
                {projectName}
                <Icon name="external-link" size={11} />
              </span>
            </div>
          </div>

          <button
            type="button"
            className="task-drawer__close"
            onClick={onClose}
            aria-label="Close task details"
          >
            <Icon name="x" size={18} />
          </button>
        </header>

        <nav className="task-drawer__tabs" aria-label="Task detail sections">
          <button
            type="button"
            className={`task-drawer__tab ${activeTab === 'overview' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button
            type="button"
            className={`task-drawer__tab ${activeTab === 'comments' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('comments')}
          >
            Comments (0)
          </button>
          <button
            type="button"
            className={`task-drawer__tab ${activeTab === 'activity' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('activity')}
          >
            Activity
          </button>
        </nav>

        {error && (
          <div className="task-drawer__error" role="alert">
            <Icon name="info" size={14} />
            <span>{error}</span>
          </div>
        )}

        <div className="task-drawer__body">
          {activeTab === 'overview' && (
            <TaskOverview
              task={task}
              members={members}
              saving={saving}
              onUpdateTask={onUpdateTask}
              onOpenActivityTab={() => setActiveTab('activity')}
            />
          )}

          {activeTab === 'comments' && (
            <TaskComments comments={[]} currentUser={currentUser} />
          )}

          {activeTab === 'activity' && <TaskActivity activities={[]} />}
        </div>

        <footer className="task-drawer__footer">
          {activeTab === 'overview' && (
            <>
              {quickCommentNotice && (
                <p className="drawer-inline-error drawer-inline-error--footer">
                  {quickCommentNotice}
                </p>
              )}
              <form
                className="task-drawer__comment-bar"
                onSubmit={handleQuickCommentSubmit}
              >
                <span className="task-comment__self-avatar">
                  {getInitials(currentUser?.name || 'Me')}
                </span>
                <input
                  type="text"
                  className="task-comments__input"
                  placeholder="Add a comment..."
                  value={quickComment}
                  onChange={(event) => {
                    setQuickComment(event.target.value)
                    if (quickCommentNotice) setQuickCommentNotice('')
                  }}
                />
                <button
                  type="submit"
                  className="task-comments__send"
                  disabled={!quickComment.trim()}
                  aria-label="Send comment"
                >
                  <Icon name="send" size={14} />
                </button>
              </form>
            </>
          )}

          <div className="task-drawer__footer-meta">
            <span>{saving ? 'Saving changes...' : 'Synced with backend'}</span>
            <button
              type="button"
              className="task-drawer__delete-btn"
              onClick={() => onDeleteTask(task)}
              disabled={saving}
            >
              <Icon name="trash" size={13} />
              Delete
            </button>
          </div>
        </footer>
      </aside>
    </div>
  )
}
